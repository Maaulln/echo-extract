import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowDown, Check, WarningCircle } from "@phosphor-icons/react";
import type { Job } from "../api";

const QUALITIES = ["128", "192", "320"] as const;

interface Props {
  activeJob: Job | null;
  trackCount: number;
  onStart: (url: string, quality: string) => Promise<void>;
}

export function Extractor({ activeJob, trackCount, onStart }: Props) {
  const [url, setUrl] = useState("");
  const [quality, setQuality] = useState<string>("192");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const busyStatus =
    activeJob?.status === "downloading" ||
    activeJob?.status === "processing" ||
    activeJob?.status === "queued";
  const doneJustNow =
    activeJob?.status === "done" || activeJob?.status === "duplicate";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!trimmed) {
      setError("Drop a link in there first.");
      inputRef.current?.focus();
      return;
    }
    if (!/^https?:\/\//.test(trimmed)) {
      setError("That doesn't look like a URL — try a full YouTube link.");
      return;
    }
    setError("");
    try {
      await onStart(trimmed, quality);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  };

  return (
    <section
      id="extract"
      className="relative z-10 flex min-h-[100dvh] flex-col justify-center px-4 sm:px-6 pt-32 pb-24"
    >
      <div className="mx-auto w-full max-w-4xl">
        {/* eyebrow */}
        <div className="mb-8 flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.24em] text-white/50">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-jade opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-jade" />
            </span>
            youtube → mp3 · free forever
          </span>
        </div>

        {/* headline */}
        <h1 className="text-center font-display font-semibold leading-[0.98] tracking-[-0.03em] text-white text-[clamp(2.6rem,8.5vw,6.5rem)]">
          Turn any video
          <br />
          into{" "}
          <span className="font-serif italic font-normal tracking-[-0.01em] bg-clip-text text-transparent bg-gradient-to-r from-jade via-emerald-300 to-violet-glow">
            pure sound.
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-center text-[15px] leading-relaxed text-white/45 sm:text-base">
          Paste a YouTube link and get a clean, high-fidelity MP3 back in
          seconds. No account, no watermark, no nonsense.
        </p>

        {/* the double-bezel input */}
        <form
          onSubmit={submit}
          className="relative mx-auto mt-12 w-full max-w-2xl p-1.5 rounded-[2rem] bg-white/[0.06] ring-1 ring-white/10 shadow-halo transition-all duration-500 ease-fluid focus-within:ring-white/20 focus-within:bg-white/[0.08]"
        >
          <div className="relative flex items-center gap-3 rounded-[calc(2rem-0.5rem)] bg-black/60 py-2 pl-5 pr-2 shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full rounded-full bg-jade/70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-jade" />
            </span>

            <input
              ref={inputRef}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onFocus={() => setError("")}
              placeholder="Paste a YouTube link…"
              autoComplete="off"
              spellCheck={false}
              className="h-12 w-full min-w-0 flex-1 bg-transparent font-display text-base text-white placeholder:text-white/25 outline-none sm:text-lg"
            />

            {/* quality segmented control */}
            <div className="hidden sm:flex items-center gap-0.5 rounded-full bg-white/[0.05] p-1 ring-1 ring-white/[0.06]">
              {QUALITIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setQuality(q)}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-semibold tracking-wide transition-all duration-300 ease-fluid ${
                    quality === q
                      ? "bg-white text-black"
                      : "text-white/45 hover:text-white"
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>

            {/* button-in-button CTA */}
            <button
              type="submit"
              disabled={busyStatus}
              className="group relative flex shrink-0 items-center gap-1 rounded-full bg-white py-1.5 pl-5 pr-1.5 text-sm font-semibold text-black transition-all duration-500 ease-magnetic hover:scale-[1.04] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-90"
            >
              <span className="whitespace-nowrap">
                {busyStatus ? "Extracting" : "Extract"}
              </span>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-black/10 transition-transform duration-500 ease-fluid group-hover:translate-y-0.5 group-hover:scale-105">
                {busyStatus ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-[1.5px] border-black/20 border-t-black" />
                ) : doneJustNow ? (
                  <Check size={18} weight="bold" />
                ) : (
                  <ArrowDown size={18} weight="bold" />
                )}
              </span>
            </button>
          </div>

          {/* live progress hairline */}
          {activeJob && (busyStatus || doneJustNow) && (
            <div className="absolute inset-x-5 bottom-0 h-[2px] origin-left overflow-hidden rounded-full">
              <div
                className="h-full w-full origin-left rounded-full bg-gradient-to-r from-jade to-violet-glow transition-transform duration-500 ease-fluid"
                style={{
                  transform: `scaleX(${Math.max(activeJob.percent, 4) / 100})`,
                }}
              />
            </div>
          )}
        </form>

        {/* status line */}
        <div className="mx-auto mt-5 flex h-6 max-w-2xl items-center justify-center gap-2 text-[13px] text-white/40">
          {error ? (
            <span className="flex items-center gap-1.5 text-red-300/90">
              <WarningCircle size={15} weight="light" /> {error}
            </span>
          ) : activeJob && busyStatus ? (
            <span className="flex items-center gap-2">
              <span className="text-white/60">
                {activeJob.percent.toFixed(0)}%
              </span>
              {activeJob.speed && (
                <span className="text-white/35">{activeJob.speed}</span>
              )}
              {activeJob.eta && (
                <span className="text-white/35">· ETA {activeJob.eta}</span>
              )}
              {activeJob.status === "processing" && (
                <span>converting to mp3…</span>
              )}
            </span>
          ) : doneJustNow ? (
            <span className="flex items-center gap-1.5 text-jade">
              <Check size={14} weight="bold" /> Saved to your library
            </span>
          ) : (
            <span>
              {trackCount > 0
                ? `${trackCount} tracks in your library — add your own below`
                : "your library is empty — start with a link"}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
