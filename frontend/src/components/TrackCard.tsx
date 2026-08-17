import { useMemo } from "react";
import { DownloadSimple, Pause, Play } from "@phosphor-icons/react";
import { coverUrl, type Track } from "../api";

const GRADIENTS = [
  ["from-emerald-500/50", "to-teal-800/50"],
  ["from-violet-500/50", "to-indigo-900/50"],
  ["from-amber-400/45", "to-orange-900/50"],
  ["from-rose-500/45", "to-purple-900/50"],
  ["from-sky-500/45", "to-blue-900/50"],
  ["from-lime-400/45", "to-emerald-900/50"],
];

function hashString(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function timeAgo(ts: number) {
  const s = Math.floor((Date.now() / 1000 - ts));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return `${Math.floor(d / 30)}mo ago`;
}

function fmtSize(bytes: number) {
  return bytes > 1_000_000_000
    ? `${(bytes / 1_000_000_000).toFixed(2)} GB`
    : `${(bytes / 1_000_000).toFixed(1)} MB`;
}

interface CardProps {
  track: Track;
  wide: boolean;
  playing: boolean;
  onPlay: (t: Track) => void;
}

export function TrackCard({ track, wide, playing, onPlay }: CardProps) {
  const [a, b] = useMemo(
    () => GRADIENTS[hashString(track.title) % GRADIENTS.length],
    [track.title],
  );

  return (
    <article className="group relative p-1.5 rounded-[2rem] bg-white/[0.05] ring-1 ring-white/10 transition-all duration-700 ease-fluid hover:bg-white/[0.08] hover:ring-white/20 hover:-translate-y-1.5">
      <div className="relative overflow-hidden rounded-[calc(2rem-0.5rem)] bg-ink shadow-[inset_0_1px_1px_rgba(255,255,255,0.06)]">
        {/* cover */}
        <div
          className={`relative ${wide ? "aspect-[16/9] lg:aspect-[21/9]" : "aspect-[16/9]"} overflow-hidden`}
        >
          {track.cover ? (
            <img
              src={coverUrl(track.name)}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-[1200ms] ease-fluid group-hover:scale-[1.06]"
            />
          ) : (
            <div
              className={`h-full w-full bg-gradient-to-br ${a} ${b} transition-transform duration-[1200ms] ease-fluid group-hover:scale-[1.06]`}
            >
              <div className="absolute inset-0 bg-[radial-gradient(90%_90%_at_20%_10%,rgba(255,255,255,0.18),transparent_55%)]" />
            </div>
          )}

          {/* hover controls */}
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-500 ease-fluid group-hover:bg-black/25 group-hover:opacity-100">
            <button
              onClick={() => onPlay(track)}
              aria-label={playing ? "Pause" : "Play"}
              className="grid h-14 w-14 scale-90 place-items-center rounded-full bg-white text-black shadow-halo transition-all duration-500 ease-magnetic hover:scale-105 active:scale-[0.97] group-hover:scale-100"
            >
              {playing ? (
                <Pause size={22} weight="fill" />
              ) : (
                <Play size={22} weight="fill" className="translate-x-[1px]" />
              )}
            </button>
          </div>

          {/* quality / download chip */}
          <div className="absolute right-3 top-3 flex items-center gap-2">
            <a
              href={`/api/tracks/${encodeURIComponent(track.name)}/file`}
              download
              aria-label="Download MP3"
              className="grid h-9 w-9 translate-y-1 place-items-center rounded-full bg-black/45 text-white/80 backdrop-blur-xl ring-1 ring-white/15 opacity-0 transition-all duration-500 ease-fluid group-hover:translate-y-0 group-hover:opacity-100 hover:bg-white hover:text-black"
            >
              <DownloadSimple size={16} weight="bold" />
            </a>
          </div>
        </div>

        {/* body — purely decorative on wide cards, must not block the play button */}
        <div
          className={`${wide ? "pointer-events-none lg:absolute lg:inset-x-0 lg:bottom-0" : ""}`}
        >
          <div
            className={`${wide ? "p-5 sm:p-6 lg:pt-24" : "p-5"} bg-gradient-to-t from-ink via-ink/95 to-transparent`}
          >
            <h3 className="font-display text-[17px] font-semibold leading-snug tracking-tight text-white line-clamp-2 sm:text-lg">
              {track.title}
            </h3>
            {track.artist && (
              <p className="mt-0.5 text-[13px] text-white/40">{track.artist}</p>
            )}
            <div className="mt-3 flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-white/30">
              <span>{fmtSize(track.size)}</span>
              <span className="h-1 w-1 rounded-full bg-white/20" />
              <span>{timeAgo(track.modified)}</span>
              <span className="ml-auto hidden items-center gap-1.5 text-jade/80 sm:flex">
                <span className="h-1 w-1 rounded-full bg-jade/70" />
                mp3
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
