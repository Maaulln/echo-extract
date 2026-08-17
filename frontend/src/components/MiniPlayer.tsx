import { useMemo, useRef } from "react";
import { DownloadSimple, Pause, Play, X } from "@phosphor-icons/react";
import { coverUrl, fileUrl, type Track } from "../api";

interface Props {
  track: Track;
  isPlaying: boolean;
  progress: number; // 0..1
  duration: number; // seconds
  onToggle: () => void;
  onSeek: (fraction: number) => void;
  onClose: () => void;
}

const PALETTE = [
  ["from-emerald-500/60", "to-teal-800/70"],
  ["from-violet-500/60", "to-indigo-900/70"],
  ["from-rose-500/50", "to-purple-900/70"],
];

function hashString(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function clock(sec: number) {
  if (!isFinite(sec) || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function MiniPlayer({
  track,
  isPlaying,
  progress,
  duration,
  onToggle,
  onSeek,
  onClose,
}: Props) {
  const barRef = useRef<HTMLDivElement>(null);
  const [a, b] = useMemo(
    () => PALETTE[hashString(track.title) % PALETTE.length],
    [track.title],
  );

  const seek = (e: React.MouseEvent) => {
    const el = barRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    onSeek(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 w-[min(22rem,calc(100vw-2.5rem))] p-1.5 rounded-[2rem] bg-black/60 ring-1 ring-white/15 backdrop-blur-2xl shadow-halo transition-all duration-700 ease-fluid">
      <div className="relative overflow-hidden rounded-[calc(2rem-0.5rem)] bg-ink/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06)]">
        <div className="flex items-center gap-3 p-3.5">
          {/* art */}
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">
            {track.cover ? (
              <img src={coverUrl(track.name)} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className={`h-full w-full bg-gradient-to-br ${a} ${b}`} />
            )}
            <span className="absolute inset-0 rounded-xl ring-1 ring-white/10" />
          </div>

          {/* meta */}
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-[13px] font-semibold tracking-tight text-white">
              {track.title}
            </p>
            <p className="truncate text-[11px] text-white/40">
              {track.artist ?? "echoextract"}
            </p>
            {/* seek */}
            <div
              ref={barRef}
              onClick={seek}
              className="group mt-2 h-[3px] origin-left cursor-pointer overflow-hidden rounded-full bg-white/10"
            >
              <div
                className="h-full w-full origin-left rounded-full bg-gradient-to-r from-jade to-violet-glow transition-transform duration-200 ease-fluid"
                style={{ transform: `scaleX(${Math.min(progress, 1)})` }}
              />
            </div>
          </div>

          {/* controls */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              onClick={onToggle}
              aria-label={isPlaying ? "Pause" : "Play"}
              className="grid h-9 w-9 place-items-center rounded-full bg-white text-black transition-transform duration-300 ease-magnetic hover:scale-105 active:scale-[0.96]"
            >
              {isPlaying ? (
                <Pause size={15} weight="fill" />
              ) : (
                <Play size={15} weight="fill" className="translate-x-[0.5px]" />
              )}
            </button>
            <a
              href={fileUrl(track.name)}
              download
              aria-label="Download"
              className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.06] text-white/70 ring-1 ring-white/10 transition-colors hover:bg-white/10 hover:text-white"
            >
              <DownloadSimple size={15} weight="bold" />
            </a>
            <button
              onClick={onClose}
              aria-label="Close player"
              className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.06] text-white/50 ring-1 ring-white/10 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X size={14} weight="bold" />
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between px-3.5 pb-2.5 text-[10px] uppercase tracking-[0.16em] text-white/30">
          <span>{clock(progress * duration)}</span>
          <span className="text-jade/70">now playing</span>
          <span>{clock(duration)}</span>
        </div>
      </div>
    </div>
  );
}
