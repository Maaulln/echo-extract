import { useCallback, useEffect, useRef, useState } from "react";
import { API, streamUrl, type Job, type Track } from "./api";
import { Atmosphere } from "./components/Atmosphere";
import { IslandNav } from "./components/IslandNav";
import { Extractor } from "./components/Extractor";
import { TrackBento } from "./components/TrackBento";
import { HowItWorks } from "./components/HowItWorks";
import { MiniPlayer } from "./components/MiniPlayer";
import { Footer } from "./components/Footer";

export default function App() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [jobs, setJobs] = useState<Record<string, Job>>({});
  const [activeJobId, setActiveJobId] = useState<string | null>(null);

  const [current, setCurrent] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioRef = useRef<HTMLAudioElement>(null);

  const refetch = useCallback(async () => {
    try {
      setTracks(await API.tracks());
    } catch {
      /* backend not reachable — keep last state */
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  // live SSE stream
  useEffect(() => {
    const es = new EventSource("/api/events");
    es.onmessage = (e) => {
      let ev: any;
      try {
        ev = JSON.parse(e.data);
      } catch {
        return;
      }
      if (ev.type === "job:new" || ev.type === "job:progress" || ev.type === "job:error" || ev.type === "job:done") {
        setJobs((prev) => ({ ...prev, [ev.job.id]: ev.job }));
        if (ev.type === "job:done" || ev.type === "job:error") refetch();
      } else if (ev.type === "tracks:changed") {
        refetch();
      }
    };
    return () => es.close();
  }, [refetch]);

  const activeJob = activeJobId ? jobs[activeJobId] ?? null : null;

  const startDownload = useCallback(
    async (url: string, quality: string) => {
      const job = await API.submit(url, quality);
      setActiveJobId(job.id);
      setJobs((prev) => ({ ...prev, [job.id]: job }));
    },
    [],
  );

  // audio wiring
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
      if (current) {
        if (audio.src !== new URL(streamUrl(current.name), location.href).href) {
          audio.src = streamUrl(current.name);
        }
        audio.play().catch(() => setIsPlaying(false));
      } else {
        audio.pause();
        audio.removeAttribute("src");
      }
  }, [current]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setProgress(audio.currentTime / (audio.duration || 1));
    const onMeta = () => setDuration(audio.duration || 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnd = () => {
      setIsPlaying(false);
      setProgress(0);
    };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnd);
    return () => {
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnd);
    };
  }, []);

  const handlePlay = useCallback(
    (track: Track) => {
      if (current?.name === track.name) {
        const audio = audioRef.current;
        if (audio?.paused) audio.play();
        else audio?.pause();
      } else {
        setCurrent(track);
      }
    },
    [current],
  );

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) audio.play();
    else audio.pause();
  }, []);

  const seek = useCallback((fraction: number) => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    audio.currentTime = fraction * audio.duration;
    setProgress(fraction);
  }, []);

  const closePlayer = useCallback(() => {
    setCurrent(null);
    setIsPlaying(false);
    setProgress(0);
  }, []);

  return (
    <div id="top" className="relative min-h-[100dvh] overflow-x-clip">
      <Atmosphere />
      <IslandNav />

      <main className="relative">
        <Extractor
          activeJob={activeJob}
          trackCount={tracks.length}
          onStart={startDownload}
        />
        <TrackBento
          tracks={tracks}
          current={current}
          isPlaying={isPlaying}
          onPlay={handlePlay}
        />
        <HowItWorks />
      </main>

      <Footer />

      {current && (
        <MiniPlayer
          track={current}
          isPlaying={isPlaying}
          progress={progress}
          duration={duration}
          onToggle={toggle}
          onSeek={seek}
          onClose={closePlayer}
        />
      )}

      <audio ref={audioRef} preload="metadata" />
    </div>
  );
}
