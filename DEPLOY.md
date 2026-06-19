# Deployment Guide

## Stack

| Component | Platform | Config |
|-----------|----------|--------|
| Frontend | [Vercel](https://vercel.com) | `frontend/` directory |
| Backend | [Render](https://render.com) | Root `Dockerfile` via `render.yaml` |

## Backend (Render)

1. Push this repo to GitHub
2. In Render Dashboard → **New Blueprint** → connect repo (uses `render.yaml`)
3. Or manually: **New Web Service** → Docker → set Dockerfile path to `./Dockerfile`
4. First deploy downloads ~500 MB of sentence-transformer models
5. Note the public URL (e.g. `https://ragbench-api.onrender.com`)

### Environment variables (Render)

| Variable | Value |
|----------|-------|
| `DATA_DIR` | `/app/data` |
| `DATABASE_URL` | `sqlite:///./ragbench.db` |

## Frontend (Vercel)

1. Import the `frontend/` directory in Vercel
2. Set environment variable:

```
NEXT_PUBLIC_API_URL=https://your-render-api.onrender.com
```

3. Deploy

### CORS

Add your Vercel URL to backend CORS. Update `backend/app/config.py` or set:

```python
cors_origins = ["https://your-app.vercel.app"]
```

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

## Docker (local backend)

```bash
docker build -t ragbench-api .
docker run -p 8000:8000 ragbench-api
```

## Verify deployment

```bash
curl https://your-api.onrender.com/api/health
curl https://your-api.onrender.com/api/datasets
```

Expected: `{"status":"ok","app":"RAGBench API"}` and a list of 3 datasets.
