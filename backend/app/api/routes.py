import csv
import io
from datetime import datetime

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import BenchmarkMetrics, BenchmarkRun
from app.schemas import (
    BenchmarkMetricsResponse,
    BenchmarkRequest,
    BenchmarkRunResponse,
    BenchmarkRunSummary,
    ConfigOptions,
    DashboardStats,
    DatasetInfo,
)
from app.services.benchmark_runner import BenchmarkRunner
from app.services.dataset_loader import list_datasets
from app.services.insights import generate_insights
from app.config import settings

router = APIRouter()


def _run_to_response(run: BenchmarkRun, db: Session) -> BenchmarkRunResponse:
    metrics = None
    insights: list[str] = []
    if run.metrics:
        metrics = BenchmarkMetricsResponse.model_validate(run.metrics, from_attributes=True)
        all_runs = (
            db.query(BenchmarkMetrics)
            .join(BenchmarkRun)
            .filter(BenchmarkRun.status == "completed")
            .all()
        )
        all_run_dicts = [
            {
                "recall_at_k": m.recall_at_k,
                "p50_latency_ms": m.p50_latency_ms,
            }
            for m in all_runs
        ]
        insights = generate_insights(
            metrics.model_dump(),
            {
                "top_k": run.top_k,
                "retrieval_method": run.retrieval_method,
                "embedding_model": run.embedding_model,
                "reranker_enabled": run.reranker_enabled,
            },
            all_run_dicts,
        )
    return BenchmarkRunResponse(
        id=run.id,
        dataset_name=run.dataset_name,
        chunking_strategy=run.chunking_strategy,
        embedding_model=run.embedding_model,
        retrieval_method=run.retrieval_method,
        reranker_enabled=run.reranker_enabled,
        top_k=run.top_k,
        created_at=run.created_at,
        status=run.status,
        error_message=run.error_message,
        metrics=metrics,
        insights=insights,
    )


@router.get("/health")
def health():
    return {"status": "ok", "app": settings.app_name}


@router.get("/datasets", response_model=list[DatasetInfo])
def get_datasets():
    datasets = list_datasets(settings.data_dir)
    return [
        DatasetInfo(
            name=d.name,
            description=d.description,
            document_count=len(d.documents),
            query_count=len(d.queries),
        )
        for d in datasets
    ]


@router.get("/config", response_model=ConfigOptions)
def get_config():
    return ConfigOptions(
        chunking_strategies=["fixed_size", "sentence"],
        embedding_models=["minilm", "mpnet"],
        retrieval_methods=["faiss", "bm25"],
        top_k_options=[3, 5, 10, 15, 20],
    )


@router.post("/benchmarks", response_model=BenchmarkRunResponse, status_code=201)
def create_benchmark(
    request: BenchmarkRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    run = BenchmarkRun(
        dataset_name=request.dataset_name,
        chunking_strategy=request.chunking_strategy,
        embedding_model=request.embedding_model,
        retrieval_method=request.retrieval_method,
        reranker_enabled=request.reranker_enabled,
        top_k=request.top_k,
        status="pending",
        created_at=datetime.utcnow(),
    )
    db.add(run)
    db.commit()
    db.refresh(run)

    run_id = run.id
    request_data = request.model_dump()

    def run_benchmark_task():
        from app.db.database import SessionLocal

        task_db = SessionLocal()
        try:
            BenchmarkRunner(task_db).run(run_id, request_data)
        finally:
            task_db.close()

    background_tasks.add_task(run_benchmark_task)

    return _run_to_response(run, db)


@router.get("/benchmarks", response_model=list[BenchmarkRunSummary])
def list_benchmarks(
    dataset: str | None = Query(None),
    status: str | None = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(BenchmarkRun).order_by(BenchmarkRun.created_at.desc())
    if dataset:
        query = query.filter(BenchmarkRun.dataset_name == dataset)
    if status:
        query = query.filter(BenchmarkRun.status == status)
    runs = query.all()
    return [
        BenchmarkRunSummary(
            id=r.id,
            dataset_name=r.dataset_name,
            chunking_strategy=r.chunking_strategy,
            embedding_model=r.embedding_model,
            retrieval_method=r.retrieval_method,
            reranker_enabled=r.reranker_enabled,
            top_k=r.top_k,
            created_at=r.created_at,
            status=r.status,
            recall_at_k=r.metrics.recall_at_k if r.metrics else None,
            mrr=r.metrics.mrr if r.metrics else None,
            p50_latency_ms=r.metrics.p50_latency_ms if r.metrics else None,
        )
        for r in runs
    ]


@router.get("/benchmarks/{run_id}", response_model=BenchmarkRunResponse)
def get_benchmark(run_id: int, db: Session = Depends(get_db)):
    run = db.query(BenchmarkRun).filter(BenchmarkRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Benchmark run not found")
    return _run_to_response(run, db)


@router.post("/benchmarks/{run_id}/rerun", response_model=BenchmarkRunResponse, status_code=201)
def rerun_benchmark(
    run_id: int,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    original = db.query(BenchmarkRun).filter(BenchmarkRun.id == run_id).first()
    if not original:
        raise HTTPException(status_code=404, detail="Benchmark run not found")

    request = BenchmarkRequest(
        dataset_name=original.dataset_name,
        chunking_strategy=original.chunking_strategy,
        embedding_model=original.embedding_model,
        retrieval_method=original.retrieval_method,
        reranker_enabled=original.reranker_enabled,
        top_k=original.top_k,
    )
    return create_benchmark(request, background_tasks, db)


@router.get("/dashboard", response_model=DashboardStats)
def get_dashboard(db: Session = Depends(get_db)):
    runs = db.query(BenchmarkRun).all()
    completed = [r for r in runs if r.status == "completed" and r.metrics]
    recalls = [r.metrics.recall_at_k for r in completed]
    latencies = [r.metrics.p50_latency_ms for r in completed]

    best_run = None
    if completed:
        best = max(completed, key=lambda r: (r.metrics.recall_at_k, -r.metrics.p50_latency_ms))
        best_run = BenchmarkRunSummary(
            id=best.id,
            dataset_name=best.dataset_name,
            chunking_strategy=best.chunking_strategy,
            embedding_model=best.embedding_model,
            retrieval_method=best.retrieval_method,
            reranker_enabled=best.reranker_enabled,
            top_k=best.top_k,
            created_at=best.created_at,
            status=best.status,
            recall_at_k=best.metrics.recall_at_k,
            mrr=best.metrics.mrr,
            p50_latency_ms=best.metrics.p50_latency_ms,
        )

    return DashboardStats(
        total_runs=len(runs),
        completed_runs=len(completed),
        avg_recall=sum(recalls) / len(recalls) if recalls else None,
        avg_latency_ms=sum(latencies) / len(latencies) if latencies else None,
        best_run=best_run,
    )


@router.get("/benchmarks/export/csv")
def export_benchmarks_csv(db: Session = Depends(get_db)):
    runs = (
        db.query(BenchmarkRun)
        .order_by(BenchmarkRun.created_at.desc())
        .all()
    )
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "id", "dataset", "chunking", "embedding", "retrieval", "reranker",
        "top_k", "status", "created_at", "recall_at_k", "mrr", "hit_rate_at_k",
        "index_time_ms", "p50_latency_ms", "p95_latency_ms", "memory_mb",
    ])
    for r in runs:
        m = r.metrics
        writer.writerow([
            r.id, r.dataset_name, r.chunking_strategy, r.embedding_model,
            r.retrieval_method, r.reranker_enabled, r.top_k, r.status,
            r.created_at.isoformat() if r.created_at else "",
            m.recall_at_k if m else "", m.mrr if m else "", m.hit_rate_at_k if m else "",
            m.index_time_ms if m else "", m.p50_latency_ms if m else "",
            m.p95_latency_ms if m else "", m.memory_mb if m else "",
        ])
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=ragbench_results.csv"},
    )
