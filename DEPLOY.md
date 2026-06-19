# Deployment Guide

Deploy when ready — configs in this repo are set up for **Vercel (frontend)** + **Render (backend, Docker)**.

## Stack

| Component | Platform | Config |
|-----------|----------|--------|
| Frontend | [Vercel](https://vercel.com) | `frontend/` root directory |
| Backend | [Render](https://render.com) | Root `Dockerfile` via `render.yaml` |

---

## Prerequisites

- [x] Repo on GitHub: https://github.com/Aanchal2004/RAGBench
- [ ] Render account
- [ ] Vercel account

---

## 1. Backend (Render)

### Option A — Blueprint (recommended)

1. Render Dashboard → **New** → **Blueprint**
2. Connect **Aanchal2004/RAGBench**
3. Render reads `render.yaml` and creates `ragbench-api`
4. First deploy takes **10–20+ minutes** (PyTorch + sentence-transformers download ~500 MB)

### Option B — Manual web service

1. **New** → **Web Service** → connect repo
2. **Runtime:** Docker
3. **Dockerfile path:** `./Dockerfile`
4. **Health check path:** `/api/health`

### `render.yaml` (already in repo)

- Binds to Render's `$PORT` (required — do not hardcode 8000)
- Health check at `/api/health`
- Env: `DATA_DIR`, `DATABASE_URL`

### Environment variables (Render)

| Variable | Value | Required |
|----------|-------|----------|
| `DATA_DIR` | `/app/data` | Set by blueprint |
| `DATABASE_URL` | `sqlite:///./ragbench.db` | Set by blueprint |
| `CORS_ORIGINS` | `["https://your-app.vercel.app"]` | After Vercel deploy |

`CORS_ORIGINS` must be a JSON array string. Add preview URLs if needed:

```
["https://ragbench.vercel.app","https://ragbench-git-main.vercel.app"]
```

5. Copy the public API URL (e.g. `https://ragbench-api.onrender.com`)

### Verify backend

```bash
curl https://ragbench-api.onrender.com/api/health
curl https://ragbench-api.onrender.com/api/datasets
```

Expected: `{"status":"ok",...}` and 3 datasets.

### Free tier notes

- Service **sleeps after ~15 min** idle → 30–60s cold start on next request
- **SQLite + artifacts are ephemeral** — run history is lost on redeploy/restart/spin-down
- Embedding models need RAM; upgrade instance if deploy OOMs

---

## 2. Frontend (Vercel)

1. Vercel → **Add New Project** → import **Aanchal2004/RAGBench**
2. **Root Directory:** `frontend` (important)
3. Framework: Next.js (auto-detected)
4. **Environment variable:**

| Variable | Value |
|----------|-------|
| `NEXT_PUBLIC_API_URL` | `https://ragbench-api.onrender.com` (your Render URL, no trailing slash) |

5. Deploy

6. Add your Vercel URL to Render as `CORS_ORIGINS` (see above), then redeploy the API if the dashboard blocks requests.

---

## 3. Post-deploy checklist

- [ ] `curl .../api/health` returns OK
- [ ] Vercel app loads datasets on the dashboard
- [ ] `CORS_ORIGINS` on Render includes your Vercel URL
- [ ] Run a test benchmark end-to-end

---

## Local development

```bash
# Terminal 1 — backend
cd backend
python -m venv .venv && .venv\Scripts\activate  # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Terminal 2 — frontend
cd frontend
cp .env.local.example .env.local
npm install && npm run dev
```

Open http://localhost:3000

---

## Docker (local — same image as Render)

```bash
docker build -t ragbench-api .
docker run -p 8000:8000 ragbench-api
```

---

## Alternative: native Python web service (Render)

Docker is recommended for FAISS/torch. If you prefer `runtime: python` instead of Docker, use `rootDir: backend`, `buildCommand: pip install -r requirements.txt`, and `startCommand: uvicorn app.main:app --host 0.0.0.0 --port $PORT`. See Render docs or open an issue if the build fails on native Python.
