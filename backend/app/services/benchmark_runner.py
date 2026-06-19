import json
import time
from pathlib import Path

import psutil
from sqlalchemy.orm import Session

from app.config import settings
from app.db.models import BenchmarkMetrics, BenchmarkRun
from app.services.chunkers import CHUNKERS, Chunk
from app.services.dataset_loader import load_corpus
from app.services.embedders import embed_texts
from app.services.insights import generate_insights
from app.services.metrics import compute_retrieval_metrics
from app.services.reranker import rerank
from app.services.retrievers import build_retriever


class BenchmarkRunner:
    def __init__(self, db: Session):
        self.db = db

    def run(self, run_id: int, request: dict) -> None:
        run = self.db.query(BenchmarkRun).filter(BenchmarkRun.id == run_id).first()
        if not run:
            return

        run.status = "running"
        self.db.commit()

        try:
            metrics = self._execute_benchmark(request)
            self._save_metrics(run, metrics)
            self._save_artifacts(run_id, request, metrics)
            run.status = "completed"
            run.error_message = None
        except Exception as exc:
            run.status = "failed"
            run.error_message = str(exc)
        finally:
            self.db.commit()

    def _execute_benchmark(self, request: dict) -> dict:
        corpus = load_corpus(settings.data_dir, request["dataset_name"])
        documents = [doc.model_dump() for doc in corpus.documents]
        queries = [q.model_dump() for q in corpus.queries]

        chunker = CHUNKERS[request["chunking_strategy"]]
        chunks: list[Chunk] = chunker(documents)
        chunk_texts = [c.text for c in chunks]
        chunk_source_map = {i: c.source_doc_id for i, c in enumerate(chunks)}

        process = psutil.Process()
        mem_before = process.memory_info().rss / (1024 * 1024)

        index_start = time.perf_counter()
        embeddings = None
        if request["retrieval_method"] == "faiss":
            embeddings = embed_texts(request["embedding_model"], chunk_texts)
        retriever = build_retriever(request["retrieval_method"], embeddings, chunk_texts)
        index_time_ms = (time.perf_counter() - index_start) * 1000

        mem_after = process.memory_info().rss / (1024 * 1024)
        memory_mb = max(mem_after - mem_before, 0.0) + (embeddings.nbytes / (1024 * 1024) if embeddings is not None else 0)

        def search_fn(query_text: str, top_k: int):
            start = time.perf_counter()
            if request["retrieval_method"] == "faiss":
                query_emb = embed_texts(request["embedding_model"], [query_text])[0]
                indices, _ = retriever.search(query_emb, top_k * 2 if request["reranker_enabled"] else top_k)
            else:
                indices, _ = retriever.search(query_text, top_k * 2 if request["reranker_enabled"] else top_k)

            if request["reranker_enabled"] and indices:
                candidate_texts = [chunk_texts[i] for i in indices]
                reranked = rerank(query_text, candidate_texts, top_k)
                indices = [indices[i] for i in reranked]

            latency_ms = (time.perf_counter() - start) * 1000
            return indices[:top_k], latency_ms

        result = compute_retrieval_metrics(
            queries=queries,
            chunk_source_map=chunk_source_map,
            search_fn=search_fn,
            top_k=request["top_k"],
        )

        return {
            "recall_at_k": result["recall_at_k"],
            "mrr": result["mrr"],
            "hit_rate_at_k": result["hit_rate_at_k"],
            "index_time_ms": index_time_ms,
            "p50_latency_ms": result["p50_latency_ms"],
            "p95_latency_ms": result["p95_latency_ms"],
            "memory_mb": memory_mb,
            "chunk_count": len(chunks),
            "query_count": len(queries),
        }

    def _save_metrics(self, run: BenchmarkRun, metrics: dict) -> None:
        db_metrics = BenchmarkMetrics(
            run_id=run.id,
            recall_at_k=metrics["recall_at_k"],
            mrr=metrics["mrr"],
            hit_rate_at_k=metrics["hit_rate_at_k"],
            index_time_ms=metrics["index_time_ms"],
            p50_latency_ms=metrics["p50_latency_ms"],
            p95_latency_ms=metrics["p95_latency_ms"],
            memory_mb=metrics["memory_mb"],
        )
        self.db.add(db_metrics)

    def _save_artifacts(self, run_id: int, request: dict, metrics: dict) -> None:
        artifact_dir = settings.artifacts_dir / str(run_id)
        artifact_dir.mkdir(parents=True, exist_ok=True)
        payload = {"config": request, "metrics": metrics}
        with open(artifact_dir / "result.json", "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)
