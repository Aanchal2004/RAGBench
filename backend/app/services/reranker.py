_reranker = None


def get_reranker():
    global _reranker
    if _reranker is None:
        from sentence_transformers import CrossEncoder

        _reranker = CrossEncoder("cross-encoder/ms-marco-MiniLM-L-6-v2")
    return _reranker


def rerank(query: str, chunk_texts: list[str], top_k: int) -> list[int]:
    if not chunk_texts:
        return []
    model = get_reranker()
    pairs = [[query, text] for text in chunk_texts]
    scores = model.predict(pairs)
    ranked_indices = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)
    return ranked_indices[:top_k]
