"""FastAPI application exposing the MP3 extractor as a web service."""

from __future__ import annotations

import asyncio
import json
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel, Field

from .jobs import (
    DOWNLOAD_DIR,
    JobManager,
    EventHub,
    cover_for,
    list_tracks,
)

app = FastAPI(title="Echo Extract — MP3 API")
hub = EventHub()
manager = JobManager(hub)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

VALID_QUALITY = {"128", "192", "320"}


class DownloadRequest(BaseModel):
    url: str = Field(min_length=4)
    quality: str = Field(default="192")


@app.on_event("startup")
async def startup() -> None:
    hub.bind(asyncio.get_running_loop())
    manager.start()


@app.get("/api/health")
async def health() -> dict:
    return {"ok": True, "jobs": list(manager.jobs.values()) is not None}


@app.post("/api/download")
async def create_download(req: DownloadRequest) -> dict:
    url = req.url.strip()
    if not url.startswith(("http://", "https://")):
        raise HTTPException(422, "That doesn't look like a URL.")
    quality = req.quality if req.quality in VALID_QUALITY else "192"
    job = manager.submit(url, quality)
    return manager.serialize(job)


@app.get("/api/jobs")
async def jobs() -> list[dict]:
    return [manager.serialize(j) for j in manager.jobs.values()]


@app.get("/api/events")
async def events(request: Request) -> StreamingResponse:
    queue = hub.subscribe()

    async def stream():
        try:
            yield f"data: {json.dumps({'type': 'hello'})}\n\n"
            while True:
                if await request.is_disconnected():
                    break
                try:
                    event = await asyncio.wait_for(queue.get(), timeout=15.0)
                    yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
                except asyncio.TimeoutError:
                    yield ": ping\n\n"
        finally:
            hub.unsubscribe(queue)

    return StreamingResponse(stream(), media_type="text/event-stream")


@app.get("/api/tracks")
async def tracks() -> list[dict]:
    return list_tracks()


@app.get("/api/tracks/{name}/stream")
async def stream_track(name: str) -> FileResponse:
    return _open_media(name)


@app.get("/api/tracks/{name}/file")
async def download_track(name: str) -> FileResponse:
    path = _safe_path(name, ".mp3")
    return FileResponse(
        path,
        media_type="audio/mpeg",
        filename=path.name,
    )


@app.get("/api/tracks/{name}/cover")
async def track_cover(name: str) -> FileResponse:
    cover = cover_for(name)
    if cover is None:
        raise HTTPException(404, "no cover")
    return FileResponse(cover)


def _safe_path(name: str, suffix: str) -> Path:
    if not name or "/" in name or "\\" in name or ".." in name:
        raise HTTPException(400, "invalid name")
    path = (DOWNLOAD_DIR / name).resolve()
    if not path.is_file() or path.suffix.lower() != suffix:
        raise HTTPException(404, "not found")
    return path


def _open_media(name: str) -> FileResponse:
    path = _safe_path(name, ".mp3")
    return FileResponse(path, media_type="audio/mpeg")


# Serve the built frontend in production (optional).
_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if (_DIST / "index.html").exists():
    from fastapi.staticfiles import StaticFiles

    app.mount("/", StaticFiles(directory=_DIST, html=True), name="frontend")
