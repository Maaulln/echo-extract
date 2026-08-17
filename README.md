# echo-extract

Turn any YouTube video into a clean, high-fidelity MP3 — a premium web UI wrapped around `yt-dlp`.

## Stack

- **Frontend** — React + Vite + TypeScript + Tailwind v4 (Ethereal Glass / bento design)
- **Backend** — FastAPI + `yt-dlp` + ffmpeg, job manager with live SSE progress
- **CLI** — original `main.py` script still works standalone

## Run

```bash
# backend (serves built UI at :8000)
.venv/bin/uvicorn server.app:app --port 8000

# frontend dev (hot reload, proxies /api to :8000)
cd frontend && npm run dev
```

## API

| Method | Path | Description |
|---|---|---|
| POST | `/api/download` | `{ url, quality: 128\|192\|320 }` → starts a download job |
| GET | `/api/events` | SSE stream: `job:new`, `job:progress`, `job:done`, `tracks:changed` |
| GET | `/api/tracks` | List downloaded tracks with cover/size metadata |
| GET | `/api/tracks/{name}/stream` | Audio streaming (Range supported) |
| GET | `/api/tracks/{name}/file` | Download the MP3 |
| GET | `/api/tracks/{name}/cover` | Cover art (YouTube thumbnail) |

Requires Python 3.10+, `yt-dlp`, `ffmpeg`, Node 20+.
