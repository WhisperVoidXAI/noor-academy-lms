"""Generate quiz questions from lesson text with an LLM, or with the built-in local engine.

The local engine builds cloze-style multiple-choice, true/false and short-answer questions from the
most informative sentences of the text, so the feature works offline and in tests.
"""

import logging
import random
import re
from typing import Literal

from pydantic import BaseModel, Field, ValidationError

from .provider import LLMError, OpenAICompatible
from .quality import assess
from .text import is_arabic, keywords, normalize, sentences, tokenize

log = logging.getLogger(__name__)
QType = Literal["mcq", "true_false", "short"]
Difficulty = Literal["easy", "medium", "hard"]


class GeneratedQuestion(BaseModel):
    type: QType
    prompt: str = Field(min_length=3)
    choices: list[str] = []
    answer: str
    explanation: str = ""
    difficulty: Difficulty = "medium"
    quality_score: float = 0.0
    quality_issues: list[str] = []


class GenerationResult(BaseModel):
    questions: list[GeneratedQuestion]
    engine: str
    language: str


def generate_quiz(
    text: str,
    *,
    count: int = 5,
    types: list[QType] | None = None,
    difficulty: Difficulty = "medium",
    llm: OpenAICompatible | None = None,
    seed: int = 7,
) -> GenerationResult:
    types = types or ["mcq", "true_false", "short"]
    language = "ar" if is_arabic(text) else "en"
    questions: list[GeneratedQuestion] = []
    engine = "local"
    if llm is not None:
        try:
            questions = _generate_with_llm(llm, text, count, types, difficulty, language)
            engine = llm.name
        except (LLMError, ValidationError) as exc:
            log.warning("LLM quiz generation failed, falling back to the local engine: %s", exc)
    if not questions:
        questions = _generate_locally(text, count, types, difficulty, language, seed)
    for q in questions:
        report = assess(q.model_dump(), text)
        q.quality_score, q.quality_issues = report.score, report.issues
    questions.sort(key=lambda q: q.quality_score, reverse=True)
    return GenerationResult(questions=questions[:count], engine=engine, language=language)


def _generate_with_llm(llm, text, count, types, difficulty, language) -> list[GeneratedQuestion]:
    system = (
        "You are an expert assessment designer. Write exam questions that test understanding of the "
        "provided lesson only. Every multiple-choice question has exactly 4 plausible options and the "
        "answer must be copied exactly from the options. True/false answers are 'True' or 'False'. "
        'Short answers are at most 8 words. Reply with JSON: {"questions": [{"type": "mcq|true_false|short", '
        '"prompt": str, "choices": [str], "answer": str, "explanation": str, "difficulty": str}]}'
    )
    lang = "Arabic" if language == "ar" else "English"
    user = (
        f"Write {count} {difficulty} questions in {lang}, using these types: {', '.join(types)}.\n\n"
        f"<lesson>\n{text[:12000]}\n</lesson>"
    )
    data = llm.chat_json([{"role": "system", "content": system}, {"role": "user", "content": user}])
    return [GeneratedQuestion.model_validate(item) for item in data.get("questions", [])][:count]


_LABELS = {
    "en": {
        "blank": "Fill in the blank: ",
        "tf": "True or false: ",
        "short": "Complete the statement: ",
        "true": "True",
        "false": "False",
        "why": "From the lesson: ",
    },
    "ar": {
        "blank": "اختر الكلمة المناسبة لملء الفراغ: ",
        "tf": "صح أم خطأ: ",
        "short": "أكمل العبارة: ",
        "true": "صح",
        "false": "خطأ",
        "why": "من الدرس: ",
    },
}


def _match_case(word: str, like: str) -> str:
    if like[:1].islower():
        return word[:1].lower() + word[1:]
    return word[:1].upper() + word[1:]


def _related(a: str, b: str) -> bool:
    """True when two terms share a stem (positive/positives), which makes a weak distractor."""
    a, b = normalize(a), normalize(b)
    return a in b or b in a or (len(a) > 4 and len(b) > 4 and a[:5] == b[:5])


def _whole_word(term: str) -> str:
    return rf"(?<!\w){re.escape(term)}(?!\w)"


def _blank_out(sentence: str, term: str) -> str:
    return re.sub(_whole_word(term), "_____", sentence, flags=re.IGNORECASE)


def _generate_locally(text, count, types, difficulty, language, seed) -> list[GeneratedQuestion]:
    rng = random.Random(seed)
    labels = _LABELS[language]
    vocab = keywords(text, limit=40)
    if len(vocab) < 4:
        return []
    rank = {normalize(k): i for i, k in enumerate(vocab)}

    candidates = []
    for sent in sentences(text):
        present = [k for k in vocab if re.search(_whole_word(k), sent, re.IGNORECASE)]
        if present:
            density = len(set(tokenize(sent)) & set(rank)) / max(len(tokenize(sent)), 1)
            candidates.append((density, sent, present))
    candidates.sort(key=lambda c: c[0], reverse=True)

    questions: list[GeneratedQuestion] = []
    used_terms: set[str] = set()
    for i, (_, sent, present) in enumerate(candidates):
        if len(questions) >= count * 2:
            break
        # easy questions target the most frequent terms; hard ones target rarer terms
        ordered = sorted(present, key=lambda k: rank[normalize(k)], reverse=difficulty == "hard")
        term = next((k for k in ordered if normalize(k) not in used_terms), None)
        if term is None:
            continue
        used_terms.add(normalize(term))
        qtype = types[i % len(types)]
        explanation = labels["why"] + sent

        if qtype == "mcq":
            pool = [
                _match_case(k, term) for k in vocab if not _related(k, term) and normalize(k) not in normalize(sent)
            ]
            if difficulty != "easy":  # closer-length distractors are harder to eliminate
                pool.sort(key=lambda k: abs(len(k) - len(term)))
            distractors = pool[:3]
            if len(distractors) < 3:
                continue
            choices = [term, *distractors]
            rng.shuffle(choices)
            questions.append(
                GeneratedQuestion(
                    type="mcq",
                    prompt=labels["blank"] + _blank_out(sent, term),
                    choices=choices,
                    answer=term,
                    explanation=explanation,
                    difficulty=difficulty,
                )
            )
        elif qtype == "true_false":
            make_false = rng.random() < 0.5
            statement, answer = sent, labels["true"]
            if make_false:
                swap = next(
                    (
                        _match_case(k, term)
                        for k in vocab
                        if not _related(k, term) and normalize(k) not in normalize(sent)
                    ),
                    None,
                )
                if swap:
                    statement = re.sub(_whole_word(term), swap, sent, flags=re.IGNORECASE)
                    answer = labels["false"]
            questions.append(
                GeneratedQuestion(
                    type="true_false",
                    prompt=labels["tf"] + statement,
                    choices=[labels["true"], labels["false"]],
                    answer=answer,
                    explanation=explanation,
                    difficulty=difficulty,
                )
            )
        else:
            questions.append(
                GeneratedQuestion(
                    type="short",
                    prompt=labels["short"] + _blank_out(sent, term),
                    answer=term,
                    explanation=explanation,
                    difficulty=difficulty,
                )
            )
    return questions


def grade_answer(question_type: str, expected: str, given: str | None) -> bool:
    if given is None:
        return False
    if question_type == "short":
        exp, got = set(tokenize(expected, keep_stopwords=True)), set(tokenize(given, keep_stopwords=True))
        return bool(exp) and len(exp & got) / len(exp) >= 0.6
    return normalize(given.strip()) == normalize(expected.strip())
