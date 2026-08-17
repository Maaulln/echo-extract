"""Background download job manager + SSE event hub for the MP3 extractor."""

from __future__ import annotations

import asyncio
import os
import re
import shutil
import tempfile
import threading
import time
import uuid
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable

from yt_dlp import YoutubeDL

ROOT = Path(__file__).resolve().parent.parent
DOWNLOAD_DIR = ROOT / "downloads"
STAGING_ROOT = Path(tempfile.gettempdir()) / "mp3d-staging"

TITLE_JUNK = re.compile(r"\s*[\[\(](?:[^\[\]()]*)[\]\)]\s*$")
ILLEGAL = re.compile(r'[<>:"/\\|?*]')


# --------------------------------------------------------------------------
# Event hub (pub/sub) for Server-Sent Events
# --------------------------------------------------------------------------

class EventHub:
    def __init__(self) -> None:
        self._subscribers: list[asyncio.Queue] = []
        self._loop: asyncio.AbstractEventLoop | None = None

    def bind(self, loop: asyncio.AbstractEventLoop) -> None:
        self._loop = loop

    async def publish(self, event: dict) -> None:
        for q in self._subscribers:
            try:
                q.put_nowait(event)
            except asyncio.QueueFull:
                pass

    def emit(self, event: dict) -> None:
        if self._loop and not self._loop.is_closed():
            asyncio.run_coroutine_threadsafe(self.publish(event), self._loop)

    def subscribe(self) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue(maxsize=256)
        self._subscribers.append(q)
        return q

    def unsubscribe(self, q: asyncio.Queue) -> None:
        try:
            self._subscribers.remove(q)
        except ValueError:
            pass


# --------------------------------------------------------------------------
# Filename helpers
# --------------------------------------------------------------------------

def strip_title_junk(name: str) -> str:
    while True:
        cleaned = TITLE_JUNK.sub("", name)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        if cleaned == name:
            break
        name = cleaned
    return name


def parse_artist_title(name: str) -> tuple[str | None, str]:
    cleaned = strip_title_junk(name)
    for sep in (" - ", " ｜ ", " | "):
        if sep in cleaned:
            artist, _, title = cleaned.partition(sep)
            if artist.strip():
                return artist.strip(), title.strip()
    return None, cleaned


def safe_filename(name: str) -> str:
    return ILLEGAL.sub("_", name).strip().strip(".").strip() or "track"


# --------------------------------------------------------------------------
# Jobs
# --------------------------------------------------------------------------

@dataclass
class Job:
    id: str
    url: str
    quality: str
    status: str = "queued"          # queued | downloading | processing | done | error | duplicate
    title: str = ""
    error: str = ""
    percent: float = 0.0
    speed: str = ""
    eta: str = ""
    filename: str = ""
    created_at: float = field(default_factory=time.time)
    finished_at: float | None = None


class JobManager:
    def __init__(self, hub: EventHub) -> None:
        self.hub = hub
        self.jobs: dict[str, Job] = {}
        self._queue: asyncio.Queue[Job] = asyncio.Queue()
        self._worker_task: asyncio.Task | None = None

    def start(self) -> None:
        if self._worker_task is None:
            self._worker_task = asyncio.get_running_loop().create_task(self._worker())

    async def _worker(self) -> None:
        while True:
            job = await self._queue.get()
            try:
                await asyncio.to_thread(self._run_job, job)
            except Exception as exc:  # noqa: BLE001 - report any failure
                job.status = "error"
                job.error = str(exc)
                self.hub.emit({"type": "job:error", "job": self.serialize(job)})
            finally:
                self._queue.task_done()

    def submit(self, url: str, quality: str) -> Job:
        job = Job(id=uuid.uuid4().hex[:10], url=url.strip(), quality=quality)
        self.jobs[job.id] = job
        self._queue.put_nowait(job)
        self.hub.emit({"type": "job:new", "job": self.serialize(job)})
        return job

    def serialize(self, job: Job) -> dict:
        return {
            "id": job.id,
            "url": job.url,
            "quality": job.quality,
            "status": job.status,
            "title": job.title,
            "error": job.error,
            "percent": round(job.percent, 1),
            "speed": job.speed,
            "eta": job.eta,
            "filename": job.filename,
            "created_at": job.created_at,
        }

    # -- actual yt-dlp work (runs in a worker thread) --------------------

    def _run_job(self, job: Job) -> None:
        job.status = "downloading"
        self.hub.emit({"type": "job:progress", "job": self.serialize(job)})

        staging = STAGING_ROOT / job.id
        staging.mkdir(parents=True, exist_ok=True)

        ydl_opts: dict[str, Any] = {
            "format": "bestaudio/best",
            "outtmpl": str(staging / "%(title)s.%(ext)s"),
            "noplaylist": True,
            "quiet": True,
            "no_warnings": True,
            "writethumbnail": True,
            "postprocessors": [
                {
                    "key": "FFmpegExtractAudio",
                    "preferredcodec": "mp3",
                    "preferredquality": job.quality,
                }
            ],
            "extractor_args": {"youtube": {"player_client": ["android", "ios", "mweb"]}},
            "progress_hooks": [lambda d: self._on_progress(job, d)],
        }

        try:
            with YoutubeDL(ydl_opts) as ydl:
                info = ydl.extract_info(job.url, download=True)
                if info is None:
                    raise RuntimeError("Could not resolve video info.")
                job.title = info.get("title") or job.title
        except Exception as exc:
            shutil.rmtree(staging, ignore_errors=True)
            raise RuntimeError(f"Download failed: {exc}") from exc

        # find the produced .mp3 and any cover art
        mp3s = list(staging.glob("*.mp3"))
        if not mp3s:
            shutil.rmtree(staging, ignore_errors=True)
            raise RuntimeError("No MP3 produced — conversion step failed.")

        covers = [
            p
            for p in staging.iterdir()
            if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".avif"}
        ]
        media = mp3s[0]
        base = strip_title_junk(media.stem)
        safe = safe_filename(base)

        job.status = "processing"
        self.hub.emit({"type": "job:progress", "job": self.serialize(job)})

        final = DOWNLOAD_DIR / f"{safe}.mp3"
        if final.exists():
            shutil.rmtree(staging, ignore_errors=True)
            job.status = "duplicate"
            job.filename = final.name
            self.hub.emit({"type": "job:done", "job": self.serialize(job)})
            self.hub.emit({"type": "tracks:changed"})
            return

        DOWNLOAD_DIR.mkdir(exist_ok=True)
        shutil.move(str(media), str(final))

        if covers:
            cover = covers[0]
            cover_dst = DOWNLOAD_DIR / f"{safe}.cover{cover.suffix.lower()}"
            try:
                shutil.move(str(cover), str(cover_dst))
            except OSError:
                pass

        shutil.rmtree(staging, ignore_errors=True)

        job.status = "done"
        job.filename = final.name
        job.percent = 100.0
        job.finished_at = time.time()
        self.hub.emit({"type": "job:done", "job": self.serialize(job)})
        self.hub.emit({"type": "tracks:changed"})

    def _on_progress(self, job: Job, d: dict) -> None:
        status = d.get("status")
        if status == "downloading":
            total = d.get("total_bytes") or d.get("total_bytes_estimate") or 0
            done = d.get("downloaded_bytes") or 0
            job.percent = (done / total * 100) if total else 0.0
            speed = d.get("speed") or 0
            eta = d.get("eta")
            job.speed = f"{speed / 1024 / 1024:.1f} MB/s" if speed else ""
            job.eta = f"{int(eta)}s" if eta else ""
            self.hub.emit({"type": "job:progress", "job": self.serialize(job)})
        elif status == "finished":
            job.percent = 100.0
            job.speed = ""
            job.eta = ""
            job.status = "processing"
            self.hub.emit({"type": "job:progress", "job": self.serialize(job)})


# --------------------------------------------------------------------------
# Track library helpers
# --------------------------------------------------------------------------

def list_tracks() -> list[dict]:
    tracks: list[dict] = []
    if not DOWNLOAD_DIR.exists():
        return tracks
    for f in DOWNLOAD_DIR.iterdir():
        if f.suffix.lower() != ".mp3":
            continue
        artist, title = parse_artist_title(f.stem)
        tracks.append(
            {
                "name": f.name,
                "title": title,
                "artist": artist,
                "size": f.stat().st_size,
                "modified": f.stat().st_mtime,
                "cover": _find_cover(f.stem) is not None,
            }
        )
    tracks.sort(key=lambda t: t["modified"], reverse=True)
    return tracks


def _find_cover(base: str) -> Path | None:
    for suffix in (".jpg", ".jpeg", ".png", ".webp", ".avif"):
        p = DOWNLOAD_DIR / f"{base}.cover{suffix}"
        if p.exists():
            return p
    return None


def cover_for(name: str) -> Path | None:
    return _find_cover(Path(name).stem)
