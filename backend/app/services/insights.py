def generate_insights(
    metrics: dict,
    config: dict,
    all_runs: list[dict] | None = None,
) -> list[str]:
    insights: list[str] = []

    recall = metrics["recall_at_k"]
    mrr = metrics["mrr"]
    p50 = metrics["p50_latency_ms"]
    p95 = metrics["p95_latency_ms"]
    index_time = metrics["index_time_ms"]

    if recall >= 0.9:
        insights.append(f"Excellent recall@{config['top_k']} ({recall:.0%}) — this config retrieves most relevant documents.")
    elif recall >= 0.7:
        insights.append(f"Good recall@{config['top_k']} ({recall:.0%}) — consider increasing top-k or trying a different chunking strategy.")
    else:
        insights.append(f"Low recall@{config['top_k']} ({recall:.0%}) — try sentence chunking, a stronger embedding model, or enable reranking.")

    if mrr >= 0.8:
        insights.append(f"Strong MRR ({mrr:.2f}) — relevant documents rank near the top.")
    elif mrr < 0.5:
        insights.append(f"Low MRR ({mrr:.2f}) — relevant documents appear too far down in results. Reranking may help.")

    if config["retrieval_method"] == "bm25" and config["embedding_model"] == "mpnet":
        insights.append("Note: BM25 ignores the embedding model choice — only chunking affects sparse retrieval.")

    if config["reranker_enabled"]:
        insights.append("Reranker is enabled — expect higher quality but added latency per query.")
    elif recall < 0.8 and p50 < 50:
        insights.append("Latency budget is low — enabling the reranker could improve ranking without heavy indexing cost.")

    if p95 > p50 * 3 and p50 > 0:
        insights.append(f"High latency variance (p50={p50:.1f}ms, p95={p95:.1f}ms) — some queries are significantly slower.")

    if index_time > 5000:
        insights.append(f"Indexing took {index_time/1000:.1f}s — larger corpora or heavier models will scale this linearly.")
    elif index_time < 1000:
        insights.append(f"Fast indexing ({index_time:.0f}ms) — this config is efficient for the current corpus size.")

    if all_runs:
        better_recall = [r for r in all_runs if r.get("recall_at_k", 0) > recall]
        if not better_recall:
            insights.append("This run has the highest recall among all completed benchmarks so far.")
        faster = [r for r in all_runs if r.get("p50_latency_ms", float("inf")) < p50]
        if not faster and len(all_runs) > 1:
            insights.append("This is the fastest configuration tested so far on p50 latency.")

    return insights
