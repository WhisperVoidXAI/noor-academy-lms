"""AI tutor: answers a student's question grounded in the lesson they are studying."""

import logging

from pydantic import BaseModel

from .provider import LLMError, OpenAICompatible
from .retrieval import BM25Index
from .text import is_arabic, keywords, normalize, sentences, tokenize

log = logging.getLogger(__name__)


class Source(BaseModel):
    lesson: str
    excerpt: str


class TutorReply(BaseModel):
    answer: str
    sources: list[Source]
    engine: str
    follow_ups: list[str]


def ask_tutor(
    question: str,
    documents: list[tuple[str, str]],
    *,
    history: list[dict] | None = None,
    llm: OpenAICompatible | None = None,
) -> TutorReply:
    """``documents`` is a list of (lesson text, lesson title); the current lesson should come first."""
    arabic = is_arabic(question)
    index = BM25Index.from_documents(documents)
    hits = index.search(question, top_k=3)
    sources = [Source(lesson=h.source, excerpt=h.text[:280]) for h in hits]
    follow_ups = _follow_ups(documents[0][0] if documents else "", arabic)

    if llm is not None:
        context = "\n\n".join(f"[{h.source}] {h.text}" for h in hits) or "(no matching passage)"
        system = (
            "You are Noor, a patient tutor. Answer using the lesson context; if the context does not cover "
            "the question, say so briefly and give general guidance. Be concise, use short paragraphs or "
            "bullet points, and answer in the student's language."
        )
        messages = [{"role": "system", "content": system}]
        messages += [m for m in (history or [])[-6:] if m.get("role") in {"user", "assistant"}]
        messages.append({"role": "user", "content": f"Lesson context:\n{context}\n\nQuestion: {question}"})
        try:
            return TutorReply(answer=llm.chat(messages), sources=sources, engine=llm.name, follow_ups=follow_ups)
        except LLMError as exc:
            log.warning("Tutor LLM call failed, using the local engine: %s", exc)

    return TutorReply(
        answer=_local_answer(question, hits, arabic), sources=sources, engine="local", follow_ups=follow_ups
    )


def _local_answer(question: str, hits, arabic: bool) -> str:
    if not hits:
        return (
            "لم أجد هذا الموضوع في الدرس الحالي. جرّب إعادة صياغة السؤال بكلمات من الدرس، أو اسأل عن مفهوم محدد."
            if arabic
            else "I couldn't find this in the current lesson. Try rephrasing with terms from the lesson, "
            "or ask about a specific concept."
        )
    terms = set(tokenize(question))
    points = []
    for hit in hits:
        best = max(sentences(hit.text) or [hit.text], key=lambda s: len(terms & set(tokenize(s))))
        if best not in points:
            points.append(best)
    intro = "إليك ما يقوله الدرس:" if arabic else "Here's what the lesson says:"
    outro = "هل تريد أن أشرح أي نقطة بمثال؟" if arabic else "Want me to explain any of these points with an example?"
    return "\n".join([intro, *[f"• {p}" for p in points], "", outro])


def _follow_ups(lesson_text: str, arabic: bool) -> list[str]:
    terms = [k for k in keywords(lesson_text, limit=12) if len(k) >= 6][:3]
    if arabic:
        return [f"ما المقصود بـ {t}؟" for t in terms]
    return [f"What is {t}?" for t in terms]


def summarize(text: str, max_points: int = 4) -> list[str]:
    """Extractive key points: the sentences that cover the most lesson keywords, in reading order."""
    vocab = {normalize(k) for k in keywords(text, limit=20)}
    sents = sentences(text)
    scored = sorted(range(len(sents)), key=lambda i: len(vocab & set(tokenize(sents[i]))), reverse=True)
    return [sents[i] for i in sorted(scored[:max_points])]
