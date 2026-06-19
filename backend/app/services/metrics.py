import numpy as np


def recall_at_k(relevant_doc_ids: set[str], retrieved_doc_ids: list[str], k: int) -> float:
    if not relevant_doc_ids:
        return 0.0
    retrieved_at_k = set(retrieved_doc_ids[:k])
    hits = len(relevant_doc_ids & retrieved_at_k)
    return hits / len(relevant_doc_ids)


def mrr(relevant_doc_ids: set[str], retrieved_doc_ids: list[str]) -> float:
    for rank, doc_id in enumerate(retrieved_doc_ids, start=1):
        if doc_id in relevant_doc_ids:
            return 1.0 / rank
    return 0.0


def hit_rate_at_k(relevant_doc_ids: set[str], retrieved_doc_ids: list[str], k: int) -> float:
    retrieved_at_k = set(retrieved_doc_ids[:k])
    return 1.0 if relevant_doc_ids & retrieved_at_k else 0.0


def percentile(values: list[float], p: float) -> float:
    if not values:
        return 0.0
    return float(np.percentile(values, p))


def compute_retrieval_metrics(
    queries: list[dict],
    chunk_source_map: dict[str, str],
    search_fn,
    top_k: int,
) -> dict:
    recalls = []
    mrrs = []
    hits = []
    latencies = []

    for query in queries:
        relevant = set(query["relevant_doc_ids"])
        retrieved_indices, latency_ms = search_fn(query["text"], top_k)
        retrieved_doc_ids = [chunk_source_map[idx] for idx in retrieved_indices]
        recalls.append(recall_at_k(relevant, retrieved_doc_ids, top_k))
        mrrs.append(mrr(relevant, retrieved_doc_ids))
        hits.append(hit_rate_at_k(relevant, retrieved_doc_ids, top_k))
        latencies.append(latency_ms)

    return {
        "recall_at_k": float(np.mean(recalls)),
        "mrr": float(np.mean(mrrs)),
        "hit_rate_at_k": float(np.mean(hits)),
        "p50_latency_ms": percentile(latencies, 50),
        "p95_latency_ms": percentile(latencies, 95),
        "latencies": latencies,
    }
