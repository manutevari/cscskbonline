from __future__ import annotations
import re
from dataclasses import dataclass
import numpy as np
from sentence_transformers import SentenceTransformer

@dataclass(frozen=True)
class SemanticChunk:
    text: str
    chunk_index: int
    start_char: int
    end_char: int
    embedding: list[float]

def cosine_similarity_matrix(vectors: np.ndarray) -> np.ndarray:
    """Numerically stable cosine similarities; zero vectors map to similarity 0."""
    vectors = np.asarray(vectors, dtype=np.float32)
    norms = np.linalg.norm(vectors, axis=1, keepdims=True)
    normalized = vectors / np.maximum(norms, 1e-12)
    return np.clip(normalized @ normalized.T, -1.0, 1.0)

class SemanticChunker:
    def __init__(self, model_name: str = "sentence-transformers/all-MiniLM-L6-v2", similarity_threshold: float = 0.70, max_chars: int = 1200, overlap_chars: int = 200):
        if not -1 <= similarity_threshold <= 1:
            raise ValueError("similarity_threshold must be between -1 and 1")
        if max_chars < 300 or overlap_chars < 0 or overlap_chars >= max_chars:
            raise ValueError("Invalid max_chars/overlap_chars")
        self.model = SentenceTransformer(model_name)
        self.threshold = similarity_threshold
        self.max_chars = max_chars
        self.overlap_chars = overlap_chars

    @staticmethod
    def _sentences(text: str) -> list[tuple[str, int, int]]:
        spans = [(m.group().strip(), m.start(), m.end()) for m in re.finditer(r".+?(?:[.!?।]+(?=\\s|$)|\\n{2,}|$)", text, re.S)]
        return [(s, a, b) for s, a, b in spans if s]

    def chunk(self, text: str) -> list[SemanticChunk]:
        sentences = self._sentences(text)
        if not sentences:
            return []
        embeddings = np.asarray(self.model.encode([s[0] for s in sentences], normalize_embeddings=False), dtype=np.float32)
        sim = cosine_similarity_matrix(embeddings)
        groups: list[list[int]] = [[0]]
        for i in range(1, len(sentences)):
            current = groups[-1]
            candidate_len = sentences[i][2] - sentences[current[0]][1]
            if float(sim[i - 1, i]) >= self.threshold and candidate_len <= self.max_chars:
                current.append(i)
            else:
                groups.append([i])
        chunks: list[SemanticChunk] = []
        for group in groups:
            start, end = sentences[group[0]][1], sentences[group[-1]][2]
            if end - start <= self.max_chars:
                body = text[start:end].strip()
                chunks.append(SemanticChunk(body, len(chunks), start, end, self.model.encode(body, normalize_embeddings=True).tolist()))
            else:
                cursor = start
                while cursor < end:
                    stop = min(cursor + self.max_chars, end)
                    body = text[cursor:stop].strip()
                    if body:
                        chunks.append(SemanticChunk(body, len(chunks), cursor, stop, self.model.encode(body, normalize_embeddings=True).tolist()))
                    if stop == end:
                        break
                    cursor = max(cursor + 1, stop - self.overlap_chars)
        return chunks
