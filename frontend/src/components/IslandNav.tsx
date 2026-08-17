import { useEffect, useState } from "react";
import { ArrowUpRight } from "@phosphor-icons/react";

const LINKS = [
  { label: "Extract", href: "#extract", delay: "delay-[120ms]" },
  { label: "Library", href: "#library", delay: "delay-[180ms]" },
  { label: "How it works", href: "#how", delay: "delay-[240ms]" },
];

export function IslandNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <header
        className={`fixed top-4 left-1/2 -translate-x-1/2 z-40 transition-all duration-700 ease-fluid ${
          scrolled && !open
            ? "scale-[0.98] opacity-95"
            : "scale-100 opacity-100"
        }`}
      >
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/50 px-3 py-2 backdrop-blur-2xl shadow-halo">
          <a href="#top" className="flex items-center gap-2.5 pl-2 pr-1">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10 ring-1 ring-white/10">
              <svg width="16" height="16" viewBox="0 0 32 32" fill="none">
                <path
                  d="M9 8v16M16 4v24M23 8v16"
                  stroke="#34d399"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="font-display text-sm font-semibold tracking-tight">
              echo<span className="text-jade">extract</span>
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-1">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="rounded-full px-4 py-2 text-[13px] font-medium text-white/55 transition-colors duration-300 hover:text-white hover:bg-white/[0.06]"
              >
                {l.label}
              </a>
            ))}
          </nav>

          <a
            href="#extract"
            className="group hidden md:flex items-center gap-2 rounded-full bg-white pl-4 pr-1.5 py-1.5 text-[13px] font-semibold text-black transition-transform duration-300 ease-magnetic hover:scale-[1.03] active:scale-[0.98]"
          >
            <span>Download a track</span>
            <span className="grid h-7 w-7 place-items-center rounded-full bg-black/10 transition-transform duration-500 ease-fluid group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
              <ArrowUpRight size={15} weight="bold" />
            </span>
          </a>

          {/* hamburger morph */}
          <button
            aria-label="Toggle menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="relative grid h-10 w-10 place-items-center rounded-full bg-white/[0.06] ring-1 ring-white/10 transition-colors hover:bg-white/10 md:hidden"
          >
            <span
              className={`absolute h-[1.5px] w-4 rounded-full bg-white transition-all duration-500 ease-fluid ${
                open ? "rotate-45" : "-translate-y-[3px]"
              }`}
            />
            <span
              className={`absolute h-[1.5px] w-4 rounded-full bg-white transition-all duration-500 ease-fluid ${
                open ? "-rotate-45" : "translate-y-[3px]"
              }`}
            />
          </button>
        </div>
      </header>

      {/* full-screen menu overlay */}
      <div
        className={`fixed inset-0 z-30 transition-all duration-700 ease-fluid ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div
          className="absolute inset-0 bg-black/80 backdrop-blur-3xl"
          onClick={() => setOpen(false)}
        />
        <div className="relative flex h-full flex-col items-center justify-center gap-2 px-6">
          {LINKS.map((l, i) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              style={{ transitionDelay: open ? `${120 + i * 90}ms` : "0ms" }}
              className={`font-display text-5xl font-semibold tracking-tight text-white/80 transition-all duration-700 ease-fluid hover:text-white ${
                open ? "translate-y-0 opacity-100 blur-0" : "translate-y-10 opacity-0 blur-md"
              }`}
            >
              {l.label}
            </a>
          ))}
          <span
            style={{ transitionDelay: open ? "420ms" : "0ms" }}
            className={`mt-8 text-[11px] uppercase tracking-[0.3em] text-white/35 transition-all duration-700 ease-fluid ${
              open ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
            }`}
          >
            free · no account · lossless to mp3
          </span>
        </div>
      </div>
    </>
  );
}
