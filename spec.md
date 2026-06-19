Project 1: RAGBench
1) End-to-end goal
Build a benchmark tool that lets a user compare RAG configurations across a few well-defined axes:
chunking strategy
embedding model
retrieval method
reranking on/off
top-k
The product should answer:
“Which RAG setup performs best for my documents, and at what latency/cost tradeoff?”
This should feel like a mini evaluation lab, not a chatbot.
2) What the project should do
A user should be able to:
Upload or select a sample dataset.
Choose a chunking strategy.
Choose one embedding model.
Choose one retrieval strategy.
Run a benchmark.
See metrics and compare runs.
Export results.
3) Scope
In scope
2–3 datasets or sample corpora
2 chunkers
2 embedding models
2 retrieval strategies
optional reranker toggle
metrics dashboard
run history
deployed web app
Out of scope
multi-tenant auth
full enterprise eval suite
dozens of models
distributed benchmark orchestration
complex experiment tracking platform
4) Recommended tech stack
Frontend
Next.js or React + Vite
Tailwind CSS
shadcn/ui for polished cards, tables, buttons, tabs
Recharts or Chart.js for plots
Backend
FastAPI
Python 3.11+
Pydantic for request/response schemas
Uvicorn
Retrieval / Benchmarking
sentence-transformers for embeddings
FAISS for local vector search
BM25 via rank-bm25 or similar
optional Qdrant only if you want one hosted vector DB comparison
numpy / pandas for metrics computation
Storage
SQLite for run history and benchmark metadata
local filesystem or object storage for uploaded files
Deployment
Frontend: Vercel or Netlify
Backend: Render or Railway
Use environment variables for API base URL
5) Core product design
Pages
Home / Dashboard
project summary
“Run benchmark” CTA
latest benchmark runs
leaderboard card
New Benchmark
dataset selector
chunking dropdown
embedding dropdown
retrieval dropdown
rerank toggle
top-k selector
run button
Results
metrics cards
comparison table
latency chart
recall chart
summary insights generated from rule-based heuristics
Run History
all previous runs
filter by dataset / config
rerun button
6) Metrics to implement
Keep metrics simple and defensible.
Retrieval metrics
Recall@k
MRR
Hit Rate@k
Performance metrics
indexing time
query latency p50/p95
memory footprint estimate
Optional qualitative metric
answer relevance or faithfulness only if you already have a simple eval dataset
7) Minimal architecture
UI
  ↓
FastAPI backend
  ↓
Benchmark runner
  ↓
Chunker / Embedder / Retriever
  ↓
Metrics computation
  ↓
SQLite + JSON run artifacts

8) Data model
Tables
benchmark_runs
id
dataset_name
chunking_strategy
embedding_model
retrieval_method
reranker_enabled
top_k
created_at
status
benchmark_metrics
run_id
recall_at_k
mrr
hit_rate_at_k
index_time_ms
p50_latency_ms
p95_latency_ms
memory_mb
9) Polished deployment target
The deployed product should feel like a real tool:
clean landing page
working forms
saved benchmark history
visible charts
no broken empty states
responsive layout
loading indicators
success/error toasts
10) 3–4 day execution plan
Day 1 — foundation + ingestion
set up repo structure
create backend skeleton
build dataset loader
implement one chunking strategy
implement one embedding model
create basic frontend shell
Day 2 — retrieval + metrics
add FAISS retrieval
add BM25 retrieval
implement Recall@k, MRR, latency measurement
save benchmark results to SQLite
show results in API response
Day 3 — dashboard + comparison
build dashboard UI
add charts and comparison table
add run history
add filter/sort controls
improve empty/error/loading states
Day 4 — polish + deploy
refine UI copy
add simple summary insights
test end-to-end flow
deploy backend + frontend
write README with screenshots and architecture
11) Acceptance criteria
The project is done when:
a user can run a benchmark end to end
results are persisted
charts render correctly
deployment works from a public URL
README explains what was benchmarked and why it matters
12) Optional UI mock prompt
Use this only if you want Cursor to generate a first-pass dashboard layout:
Create a clean benchmark dashboard for a RAG evaluation tool. Use a modern SaaS layout with a left or top nav, a “New Benchmark” form, metric cards, a comparison table, and 2–3 simple charts. Keep the UI minimal, professional, and readable, with plenty of spacing and polished empty/loading states. Use Tailwind and shadcn-style components.

