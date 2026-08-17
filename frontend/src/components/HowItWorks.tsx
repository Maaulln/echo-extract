import { LinkSimple, Waveform, CloudArrowDown } from "@phosphor-icons/react";
import { useInView } from "../hooks/useInView";

const STEPS = [
  {
    n: "01",
    icon: LinkSimple,
    title: "Paste a link",
    body: "Any public YouTube video. Playlists off, single tracks on.",
  },
  {
    n: "02",
    icon: Waveform,
    title: "We extract",
    body: "Best available audio is pulled and converted to clean MP3.",
  },
  {
    n: "03",
    icon: CloudArrowDown,
    title: "It’s yours",
    body: "Stream it here or download the file — it stays in your library.",
  },
];

export function HowItWorks() {
  const { ref, inView } = useInView<HTMLDivElement>(0.15);

  return (
    <section
      id="how"
      ref={ref}
      className="relative z-10 mx-auto max-w-6xl scroll-mt-28 px-4 py-24 sm:px-6"
    >
      <div className="mb-12 max-w-md">
        <span className="mb-4 inline-block rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.24em] text-white/50">
          how it works
        </span>
        <h2 className="font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Zero friction,
          <br />
          <span className="font-serif italic font-normal text-white/70">
            three moves.
          </span>
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <div
            key={s.n}
            className={`reveal ${inView ? "reveal-in" : ""} group relative overflow-hidden p-1.5 rounded-[2rem] bg-white/[0.05] ring-1 ring-white/10 transition-all duration-700 ease-fluid hover:bg-white/[0.08] hover:-translate-y-1`}
            style={{ transitionDelay: `${i * 110}ms` }}
          >
            <div className="relative rounded-[calc(2rem-0.5rem)] bg-ink px-7 py-9 shadow-[inset_0_1px_1px_rgba(255,255,255,0.06)]">
              <span className="absolute right-6 top-6 font-display text-[13px] font-medium tracking-[0.2em] text-white/20">
                {s.n}
              </span>
              <span className="mb-8 grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.06] text-jade ring-1 ring-white/10 transition-transform duration-700 ease-fluid group-hover:-translate-y-1">
                <s.icon size={22} weight="light" />
              </span>
              <h3 className="font-display text-xl font-semibold tracking-tight text-white">
                {s.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-white/40">
                {s.body}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
