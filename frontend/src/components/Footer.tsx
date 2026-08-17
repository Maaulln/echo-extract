export function Footer() {
  return (
    <footer className="relative z-10 mt-10 border-t border-white/[0.06] px-6 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-[13px] text-white/30 sm:flex-row">
        <p className="font-display font-medium tracking-tight text-white/50">
          echo<span className="text-jade">extract</span>
        </p>
        <p className="text-center">
          Built on yt-dlp · for personal, private use only.
        </p>
        <p>Respect the artists.</p>
      </div>
    </footer>
  );
}
