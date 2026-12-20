"""Language-aware text utilities for Arabic and English (no external NLP dependencies)."""

import re
from collections import Counter

_AR_DIACRITICS = re.compile(r"[\u0617-\u061A\u064B-\u0652\u0670\u0640]")
_TOKEN = re.compile(r"[\w\u064B-\u0652\u0670\u0640]+", re.UNICODE)  # letters + Arabic diacritics, not ؟ or ،
_SENTENCE_SPLIT = re.compile(r"(?<=[.!?؟\n])\s+")

STOPWORDS = {
    # English
    "a",
    "an",
    "the",
    "and",
    "or",
    "but",
    "if",
    "of",
    "to",
    "in",
    "on",
    "for",
    "with",
    "by",
    "at",
    "from",
    "is",
    "are",
    "was",
    "were",
    "be",
    "been",
    "it",
    "its",
    "this",
    "that",
    "these",
    "those",
    "as",
    "can",
    "into",
    "than",
    "then",
    "so",
    "such",
    "you",
    "your",
    "we",
    "our",
    "they",
    "their",
    "has",
    "have",
    "had",
    "not",
    "no",
    "do",
    "does",
    "what",
    "which",
    "who",
    "how",
    "why",
    "when",
    "where",
    "each",
    "also",
    "more",
    "most",
    "other",
    "some",
    "any",
    "all",
    "one",
    "two",
    "use",
    "used",
    "using",
    "about",
    "between",
    "will",
    # Arabic
    "في",
    "من",
    "على",
    "الى",
    "إلى",
    "عن",
    "مع",
    "هذا",
    "هذه",
    "ذلك",
    "التي",
    "الذي",
    "هو",
    "هي",
    "ما",
    "لا",
    "ان",
    "أن",
    "إن",
    "كان",
    "كانت",
    "او",
    "أو",
    "ثم",
    "كل",
    "قد",
    "لم",
    "لن",
    "بين",
    "عند",
    "حتى",
    "اذا",
    "إذا",
    "قبل",
    "بعد",
    "يجب",
    "ويجب",
    "تكون",
    "يكون",
    "جدا",
    "جدًا",
    "لكن",
    "مثل",
    "بها",
    "فيها",
    "منها",
    "له",
    "لها",
    "تلك",
    "اي",
    "أي",
    "غير",
    "اكثر",
    "أكثر",
    "اقل",
    "أقل",
    "مما",
    "كما",
    "عندما",
    "حيث",
    "ليس",
    "وليس",
    "غالبا",
    "غالبًا",
    "يمكن",
    "الذين",
    "وهو",
    "وهي",
    "هناك",
    "خلال",
    "حول",
    "عبر",
    "ايضا",
    "أيضًا",
    "فقط",
}


def normalize(text: str) -> str:
    """Lower-case and normalise common Arabic letter variants so that matching is robust."""
    text = _AR_DIACRITICS.sub("", text.lower())
    return text.translate(str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ة": "ه", "ى": "ي", "ؤ": "و", "ئ": "ي"}))


_AR_PREFIXES = ("وال", "بال", "كال", "فال", "لل", "ال", "و", "ف", "ب", "ل")


def stem(token: str) -> str:
    """Strip attached Arabic conjunctions/prepositions and the article (والوسيط → وسيط); English is unchanged."""
    if token and "\u0600" <= token[0] <= "\u06ff":
        for prefix in _AR_PREFIXES:
            if token.startswith(prefix) and len(token) - len(prefix) >= 3:
                return token[len(prefix) :]
    return token


def tokenize(text: str, *, keep_stopwords: bool = False) -> list[str]:
    tokens = _TOKEN.findall(normalize(text))
    return [stem(t) for t in tokens if keep_stopwords or (t not in STOPWORDS and len(t) > 1)]


def sentences(text: str) -> list[str]:
    plain = re.sub(r"[#>*`_]+", " ", text)
    parts = (s.strip(" -•\t") for s in _SENTENCE_SPLIT.split(plain))
    return [p for p in parts if len(p.split()) >= 5]


def is_arabic(text: str) -> bool:
    letters = [c for c in text if c.isalpha()]
    return bool(letters) and sum("\u0600" <= c <= "\u06ff" for c in letters) / len(letters) > 0.3


def keywords(text: str, limit: int = 12) -> list[str]:
    """Most informative terms of a text (frequency weighted by length), original casing preserved."""
    originals: dict[str, str] = {}
    for word in _TOKEN.findall(text):
        originals.setdefault(stem(normalize(word)), word)
    counts = Counter(tokenize(text))
    ranked = sorted(counts, key=lambda t: (counts[t] * min(len(t), 10), t), reverse=True)
    return [originals.get(t, t) for t in ranked if not t.isdigit()][:limit]
