"""Rule-based quality checks for generated questions (0–100 score plus human-readable issues)."""

from dataclasses import dataclass, field

from .text import normalize, tokenize


@dataclass
class QualityReport:
    score: float
    issues: list[str] = field(default_factory=list)

    @property
    def verdict(self) -> str:
        return "excellent" if self.score >= 85 else "good" if self.score >= 70 else "needs_review"


def assess(question: dict, source_text: str = "") -> QualityReport:
    qtype, prompt = question.get("type"), (question.get("prompt") or "").strip()
    choices = [c.strip() for c in question.get("choices") or []]
    answer = (question.get("answer") or "").strip()
    score, issues = 100.0, []

    def penalty(points: float, message: str) -> None:
        nonlocal score
        score -= points
        issues.append(message)

    if len(prompt.split()) < 4:
        penalty(25, "Prompt is too short to be unambiguous")
    if len(prompt) > 400:
        penalty(10, "Prompt is very long; consider splitting it")
    if not answer:
        penalty(60, "Missing correct answer")

    if qtype == "mcq":
        if len(choices) < 3:
            penalty(30, "Multiple-choice questions need at least 3 options")
        if len({normalize(c) for c in choices}) != len(choices):
            penalty(30, "Duplicate options")
        if answer and normalize(answer) not in {normalize(c) for c in choices}:
            penalty(60, "Correct answer is not one of the options")
        if any(not c for c in choices):
            penalty(20, "Empty option")
        lengths = [len(c) for c in choices if c]
        if answer and lengths and len(answer) > 2.5 * (sum(lengths) / len(lengths)):
            penalty(10, "Correct option is much longer than the distractors (gives the answer away)")
        if {"all of the above", "none of the above"} & {c.lower() for c in choices}:
            penalty(5, "Avoid 'all/none of the above'")
    elif qtype == "true_false":
        if normalize(answer) not in {"true", "false", "صح", "خطا"}:
            penalty(60, "True/false answer must be True or False")
    elif qtype == "short" and len(answer.split()) > 12:
        penalty(15, "Model answer is long for a short-answer question")

    if answer and qtype != "true_false" and normalize(answer) in normalize(prompt):
        penalty(35, "The prompt contains the answer")

    if source_text:
        grounded = set(tokenize(source_text))
        content = set(tokenize(prompt + " " + answer))
        if content and len(content & grounded) / len(content) < 0.3:
            penalty(20, "Question is weakly grounded in the source material")

    return QualityReport(max(round(score, 1), 0.0), issues)
