# RAGBench

A mini evaluation lab for comparing RAG (Retrieval-Augmented Generation) configurations — not a chatbot.

> **Which RAG setup performs best for my documents, and at what latency/cost tradeoff?**

[![GitHub](https://img.shields.io/badge/GitHub-Aanchal2004%2FRAGBench-181717?logo=github)](https://github.com/Aanchal2004/RAGBench)

---

## Why RAGBench exists

RAG pipelines have many knobs — chunking, embeddings, dense vs sparse retrieval, reranking, top-k — and teams often tune them by gut feel or anecdotal chat tests. That makes it hard to answer basic engineering questions:

- Does BM25 or FAISS retrieve better **on your corpus**?
- Is a heavier embedding model worth the indexing cost?
- Does enabling a reranker improve Recall@k enough to justify +200ms latency?

**RAGBench** is a small, reproducible benchmark harness. You pick a labeled dataset, run a configuration, and get retrieval metrics plus latency — so you can compare setups on equal footing and track runs over time.

### What this is

- A **retrieval evaluation lab** with fixed axes and defensible metrics
- A **FastAPI + Next.js** app with dashboard, run history, charts, and CSV export
- A **learning/portfolio project** demonstrating end-to-end ML tooling (chunk → embed → retrieve → score)

### What this is not

See [Out of scope](#out-of-scope) below.

---

## How it works

```mermaid
flowchart LR
  UI[Next.js UI] -->|REST| API[FastAPI]
  API --> Runner[BenchmarkRunner]
  Runner --> Chunk[Chunker]
  Runner --> Embed[Embedder]
  Runner --> Retrieve[Retriever]
  Retrieve --> Rerank[Reranker optional]
  Runner --> Metrics[Metrics engine]
  Metrics --> Store[(SQLite + JSON artifacts)]
  Store --> UI
```

1. **Load corpus** — documents + queries with ground-truth relevant doc IDs  
2. **Chunk** — split documents via fixed-size or sentence strategy  
3. **Index** — build FAISS (dense) or BM25 (sparse) index; optionally load cross-encoder for reranking  
4. **Evaluate** — for each query, retrieve top-k chunks, map to source docs, compute Recall@k, MRR, Hit Rate@k  
5. **Measure** — index time, p50/p95 query latency, memory estimate  
6. **Persist** — save run config + metrics to SQLite; export CSV from the UI  

### Configuration axes

| Axis | Options |
|------|---------|
| **Datasets** | `tech_faq`, `health_wellness`, `finance_basics` |
| **Chunking** | Fixed-size (300 chars + overlap) · Sentence (3 sentences/chunk) |
| **Embeddings** | MiniLM-L6-v2 (fast) · MPNet-base-v2 (accurate) — used with FAISS only |
| **Retrieval** | FAISS (dense) · BM25 (sparse) |
| **Reranker** | Optional cross-encoder (`ms-marco-MiniLM-L-6-v2`) |
| **Top-K** | 3, 5, 10, 15, 20 |

### Metrics

| Metric | What it measures |
|--------|------------------|
| **Recall@k** | Fraction of relevant documents found in top-k |
| **MRR** | How highly the first relevant doc ranks |
| **Hit Rate@k** | % of queries with at least one relevant doc in top-k |
| **Index time** | Time to chunk, embed (if FAISS), and build index |
| **p50 / p95 latency** | Per-query retrieval (+ rerank) speed |
| **Memory** | Rough footprint of index/embeddings during run |

> **Note:** Sample corpora are small and queries are keyword-aligned, so scores often hit 100%. Treat results as **relative comparisons between configs**, not production SLA claims. See [Next steps](#next-steps) for harder eval data.

---

## Quick start

### Prerequisites

- Python 3.11+
- Node.js 18+
- ~2 GB disk (first run downloads sentence-transformer models)

### 1. Clone

```bash
git clone https://github.com/Aanchal2004/RAGBench.git
cd RAGBench
```

### 2. Backend

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- API: http://localhost:8000  
- Docs: http://localhost:8000/docs  

If port 8000 is busy, use another port (e.g. `8002`) and update the frontend env below.

### 3. Frontend

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

- App: http://localhost:3000  
- Set `NEXT_PUBLIC_API_URL` in `.env.local` if the API is not on port 8000  

### 4. Run a benchmark

1. Open the dashboard → **New Benchmark**
2. Pick dataset + chunking + retrieval + optional reranker
3. View results, compare runs, export CSV from **Run History**

### Docker (API only)

```bash
docker build -t ragbench-api .
docker run -p 8000:8000 ragbench-api
```

---

## Screenshots

### Dashboard

Summary stats, leaderboard, latest runs, and comparison charts. Sidebar navigation with dark mode toggle.

![RAGBench dashboard — metrics, leaderboard, and run history](screenshot/dashboard.png)

### New Benchmark

Configure dataset, chunking, embedding model, retrieval method, top-k, and optional reranker before running a retrieval eval.

![RAGBench new benchmark configuration form](screenshot/new-benchmark.png)

---

## Project structure

```
RAGBench/
├── backend/           # FastAPI, benchmark runner, SQLite
│   └── app/
│       ├── api/       # REST routes
│       ├── db/        # SQLAlchemy models
│       └── services/  # Chunkers, retrievers, metrics, insights
├── frontend/          # Next.js dashboard (dark mode, sidebar)
├── data/              # 3 labeled sample corpora
├── screenshot/        # UI screenshots for README
├── Dockerfile
├── render.yaml        # Render deployment
├── DEPLOY.md          # Vercel + Render guide
└── spec.md            # Original product spec
```

---

## API overview

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/datasets` | List corpora |
| GET | `/api/config` | Available options |
| POST | `/api/benchmarks` | Start a run |
| GET | `/api/benchmarks` | List runs (filterable) |
| GET | `/api/benchmarks/{id}` | Run details + insights |
| POST | `/api/benchmarks/{id}/rerun` | Rerun same config |
| GET | `/api/dashboard` | Stats + leaderboard |
| GET | `/api/benchmarks/export/csv` | Export all results |

---

## Deployment

Ready to deploy — no code changes needed. See **[DEPLOY.md](DEPLOY.md)** for step-by-step setup.

| Step | Platform | What to do |
|------|----------|------------|
| 1 | **Render** | New Blueprint → connect repo → uses `render.yaml` + `Dockerfile` |
| 2 | **Vercel** | Import repo, root = `frontend`, set `NEXT_PUBLIC_API_URL` |
| 3 | **Render** | Add `CORS_ORIGINS` with your Vercel URL |

Configs included: `render.yaml`, `Dockerfile`, `frontend/vercel.json`, `frontend/.env.local.example`.

---

## Out of scope

These were intentionally excluded to keep the project shippable in a few days:

| Excluded | Reason |
|----------|--------|
| Multi-tenant auth | Single-user lab tool |
| Custom dataset upload UI | Fixed sample corpora only |
| Chat / answer generation | Retrieval eval only |
| Dozens of models | Two embedders, two retrievers — enough to compare axes |
| Grid search / hyperparameter sweeps | One config per run; user runs multiple benchmarks |
| Distributed orchestration | Local/single-server runs |
| MLflow / W&B integration | SQLite + CSV is sufficient |
| Hosted vector DB (Qdrant, Pinecone) | FAISS + BM25 cover dense vs sparse |
| Production-grade memory metrics | Rough estimate only; reranker load not fully accounted |
| Enterprise eval suites | Not a replacement for RAGAS, DeepEval, etc. |

---

## Next steps

Ideas for extending the project:

### Evaluation quality
- [ ] Import a **harder public dataset** (e.g. BEIR subset, Natural Questions sample)
- [ ] Support **multiple relevant docs per query** and partial recall
- [ ] Add **chunk-level labels** instead of doc-level only
- [ ] Honest **memory reporting** including loaded model weights

### Product features
- [ ] **Upload custom corpus** (JSON/CSV) with query–relevance pairs
- [ ] **Collapsible sidebar** on desktop
- [ ] **Grid search** — run all combinations of 2×2×2 configs in one click
- [ ] **Answer generation + faithfulness** when Q&A pairs exist

### Engineering
- [ ] CI pipeline (lint, backend smoke test, frontend build)
- [ ] Pin model versions and cache embeddings between runs
- [ ] PostgreSQL instead of SQLite for deployed multi-user use
- [ ] Live deployment badges in README (Vercel + Render URLs)

---

## Tech stack

| Layer | Choice |
|-------|--------|
| Frontend | Next.js 16, Tailwind CSS 4, Recharts, Plus Jakarta Sans |
| Backend | FastAPI, Pydantic, SQLAlchemy, Uvicorn |
| Retrieval | sentence-transformers, FAISS, rank-bm25 |
| Storage | SQLite + JSON artifacts |

---

## License

MIT
