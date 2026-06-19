import numpy as np
from rank_bm25 import BM25Okapi  # type: ignore[import-untyped]

try:
    import faiss
except ImportError:
    faiss = None


class FaissRetriever:
    def __init__(self, embeddings: np.ndarray):
        if faiss is None:
            raise RuntimeError("faiss-cpu is not installed")
        dim = embeddings.shape[1]
        self.index = faiss.IndexFlatIP(dim)
        norms = np.linalg.norm(embeddings, axis=1, keepdims=True)
        normalized = embeddings / np.clip(norms, 1e-10, None)
        self.index.add(normalized)

    def search(self, query_embedding: np.ndarray, top_k: int) -> tuple[list[int], list[float]]:
        norm = np.linalg.norm(query_embedding)
        query = (query_embedding / max(norm, 1e-10)).reshape(1, -1).astype(np.float32)
        scores, indices = self.index.search(query, top_k)
        return indices[0].tolist(), scores[0].tolist()


class BM25Retriever:
    def __init__(self, texts: list[str]):
        tokenized = [text.lower().split() for text in texts]
        self.bm25 = BM25Okapi(tokenized)

    def search(self, query: str, top_k: int) -> tuple[list[int], list[float]]:
        scores = self.bm25.get_scores(query.lower().split())
        top_indices = np.argsort(scores)[::-1][:top_k]
        return top_indices.tolist(), [float(scores[i]) for i in top_indices]


def build_retriever(method: str, embeddings: np.ndarray | None, texts: list[str]):
    if method == "faiss":
        if embeddings is None:
            raise ValueError("FAISS requires embeddings")
        return FaissRetriever(embeddings)
    if method == "bm25":
        return BM25Retriever(texts)
    raise ValueError(f"Unknown retrieval method: {method}")
