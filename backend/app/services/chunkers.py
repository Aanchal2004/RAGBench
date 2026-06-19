from dataclasses import dataclass
import re


@dataclass
class Chunk:
    id: str
    text: str
    source_doc_id: str


def chunk_fixed_size(documents: list[dict], chunk_size: int = 300, overlap: int = 50) -> list[Chunk]:
    chunks: list[Chunk] = []
    chunk_idx = 0
    for doc in documents:
        text = doc["text"]
        start = 0
        while start < len(text):
            end = start + chunk_size
            chunk_text = text[start:end].strip()
            if chunk_text:
                chunks.append(
                    Chunk(
                        id=f"chunk_{chunk_idx:04d}",
                        text=chunk_text,
                        source_doc_id=doc["id"],
                    )
                )
                chunk_idx += 1
            if end >= len(text):
                break
            start = end - overlap
    return chunks


def chunk_by_sentence(documents: list[dict], max_sentences: int = 3) -> list[Chunk]:
    sentence_pattern = re.compile(r"(?<=[.!?])\s+")
    chunks: list[Chunk] = []
    chunk_idx = 0
    for doc in documents:
        sentences = [s.strip() for s in sentence_pattern.split(doc["text"]) if s.strip()]
        for i in range(0, len(sentences), max_sentences):
            group = sentences[i : i + max_sentences]
            chunk_text = " ".join(group)
            if chunk_text:
                chunks.append(
                    Chunk(
                        id=f"chunk_{chunk_idx:04d}",
                        text=chunk_text,
                        source_doc_id=doc["id"],
                    )
                )
                chunk_idx += 1
    return chunks


CHUNKERS = {
    "fixed_size": chunk_fixed_size,
    "sentence": chunk_by_sentence,
}
