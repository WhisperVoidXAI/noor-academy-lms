"""Small BM25 index used to ground the AI tutor in the lesson the student is reading."""

import math
from collections import Counter
from dataclasses import dataclass

from .text import sentences, tokenize


@dataclass(frozen=True)
class Passage:
    text: str
    source: str
    score: float = 0.0


class BM25Index:
    def __init__(self, passages: list[tuple[str, str]], k1: float = 1.5, b: float = 0.75):
        self.passages = passages
        self.docs = [tokenize(text) for text, _ in passages]
        self.k1, self.b = k1, b
        self.avg_len = sum(map(len, self.docs)) / max(len(self.docs), 1)
        df = Counter(term for doc in self.docs for term in set(doc))
        n = len(self.docs)
        self.idf = {term: math.log(1 + (n - freq + 0.5) / (freq + 0.5)) for term, freq in df.items()}

    @classmethod
    def from_documents(cls, documents: list[tuple[str, str]], window: int = 2) -> "BM25Index":
        """Split each (text, source) document into overlapping passages of ``window`` sentences."""
        passages: list[tuple[str, str]] = []
        for text, source in documents:
            sents = sentences(text) or [text]
            for i in range(0, len(sents), max(window - 1, 1)):
                passages.append((" ".join(sents[i : i + window]), source))
        return cls(passages)

    def search(self, query: str, top_k: int = 3) -> list[Passage]:
        terms = tokenize(query)
        scored: list[Passage] = []
        for (text, source), doc in zip(self.passages, self.docs, strict=True):
            tf = Counter(doc)
            score = 0.0
            for term in terms:
                if term in tf:
                    freq = tf[term]
                    norm = freq + self.k1 * (1 - self.b + self.b * len(doc) / (self.avg_len or 1))
                    score += self.idf[term] * freq * (self.k1 + 1) / norm
            if score > 0:
                scored.append(Passage(text, source, round(score, 3)))
        return sorted(scored, key=lambda p: p.score, reverse=True)[:top_k]
