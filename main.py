#!/usr/bin/env python3
"""
Script CLI sederhana untuk download musik MP3 dari YouTube.

Kebutuhan:
- pip install yt-dlp
- ffmpeg terinstall di sistem (lihat README.md)

Cara pakai:
    python download_mp3.py
    -> paste URL YouTube, tekan Enter, tunggu sampai selesai
    -> ketik 'q' untuk keluar
"""

import os
from yt_dlp import YoutubeDL

OUTPUT_DIR = "downloads"
QUALITY = "192"  # kbps


def download_mp3(url: str) -> None:
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    ydl_opts = {
        "format": "bestaudio/best",
        "outtmpl": os.path.join(OUTPUT_DIR, "%(title)s.%(ext)s"),
        "postprocessors": [
            {
                "key": "FFmpegExtractAudio",
                "preferredcodec": "mp3",
                "preferredquality": QUALITY,
            }
        ],
        "noplaylist": True,
        "quiet": False,
        "no_warnings": False,
        # fallback client, membantu menghindari HTTP 403 dari YouTube
        "extractor_args": {"youtube": {"player_client": ["android", "ios", "mweb"]}},
    }

    try:
        with YoutubeDL(ydl_opts) as ydl:
            ydl.download([url])
        print(f"\n✅ Selesai! File tersimpan di folder '{OUTPUT_DIR}/'\n")
    except Exception as e:
        print(f"\n❌ Gagal download: {e}\n")


def main() -> None:
    print("=== YouTube to MP3 Downloader ===")
    print(f"File akan disimpan di: ./{OUTPUT_DIR}/")
    print("Ketik 'q' untuk keluar.\n")

    while True:
        url = input("Paste URL YouTube: ").strip()
        if url.lower() in ("q", "quit", "exit"):
            print("Sampai jumpa!")
            break
        if not url:
            continue
        download_mp3(url)


if __name__ == "__main__":
    main()