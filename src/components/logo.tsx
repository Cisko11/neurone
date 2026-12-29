export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path d="M5 14h6M17 8l5-3M17 14h6M17 20l5 3M11 14l6-6M11 14l6 6" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="5" cy="14" r="2.6" fill="currentColor" />
        <circle cx="20.5" cy="5" r="2" fill="currentColor" />
        <circle cx="23" cy="14" r="2.2" fill="#d9482b" />
        <circle cx="20.5" cy="23" r="2" fill="currentColor" />
        <circle cx="14" cy="14" r="3.4" fill="currentColor" />
      </svg>
      {!compact && (
        <span className="font-display text-[1.35rem] font-semibold tracking-tight leading-none">
          Neurone
        </span>
      )}
    </span>
  );
}
