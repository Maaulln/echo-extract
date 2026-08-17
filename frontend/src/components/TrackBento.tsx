import { useInView } from "../hooks/useInView";
import { TrackCard } from "./TrackCard";
import type { Track } from "../api";

const SPANS = [
  "lg:col-span-7",
  "lg:col-span-5",
  "lg:col-span-4",
  "lg:col-span-8",
  "lg:col-span-5",
  "lg:col-span-7",
  "lg:col-span-4",
];

interface Props {
  tracks: Track[];
  current: Track | null;
  isPlaying: boolean;
  onPlay: (t: Track) => void;
}

export function TrackBento({ tracks, current, isPlaying, onPlay }: Props) {
  const { ref, inView } = useInView<HTMLDivElement>(0.05);

  return (
    <section
      id="library"
      ref={ref}
      className="relative z-10 mx-auto max-w-6xl scroll-mt-28 px-4 py-24 sm:px-6"
    >
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
        <div>
          <span className="mb-4 inline-block rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.24em] text-white/50">
            the vault
          </span>
          <h2 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
            Your library
          </h2>
        </div>
        <span className="rounded-full bg-white/[0.06] px-4 py-2 text-[13px] font-medium text-white/50 ring-1 ring-white/10">
          {tracks.length} {tracks.length === 1 ? "track" : "tracks"}
        </span>
      </div>

      <div
        className="grid grid-cols-1 gap-5 lg:grid-cols-12"
        style={{ transitionDelay: "0ms" }}
      >
        {tracks.map((t, i) => (
          <div
            key={t.name}
            className={`reveal ${inView ? "reveal-in" : ""} ${SPANS[i % SPANS.length]}`}
            style={{ transitionDelay: `${Math.min((i % SPANS.length) * 70, 350)}ms` }}
          >
            <TrackCard
              track={t}
              wide={["lg:col-span-7", "lg:col-span-8"].includes(SPANS[i % SPANS.length])}
              playing={current?.name === t.name && isPlaying}
              onPlay={onPlay}
            />
          </div>
        ))}
      </div>

      {tracks.length === 0 && (
        <div className="grid place-items-center rounded-[2rem] border border-dashed border-white/10 bg-white/[0.02] py-24 text-center">
          <p className="text-sm text-white/35">
            Nothing here yet — drop your first link above.
          </p>
        </div>
      )}
    </section>
  );
}
