const R = 42;
const CIRCUMFERENCE = 2 * Math.PI * R;

/** A progress ring with the percentage in the middle, and an optional caption under it. `fraction` runs from 0 to 1. */
export function Ring({ fraction, label, caption }: { fraction: number; label: string; caption?: string | undefined }) {
  const percent = Math.floor(fraction * 100);
  return (
    <svg className="ring" viewBox="0 0 100 100" role="img" aria-label={`${label}: ${percent}%`} data-complete={fraction >= 1}>
      <circle className="ring-track" cx="50" cy="50" r={R} />
      {fraction > 0 && (
        <circle
          className="ring-fill"
          cx="50"
          cy="50"
          r={R}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - Math.min(1, fraction))}
          transform="rotate(-90 50 50)"
        />
      )}
      {/* The pixel theme cuts the ring into blocks with these gaps; other themes hide them. */}
      <circle className="ring-ticks" cx="50" cy="50" r={R} strokeDasharray={`3 ${CIRCUMFERENCE / 20 - 3}`} />
      <text className="ring-text" x="50" y={caption ? 45 : 50}>
        {percent}%
      </text>
      {caption && (
        <text className="ring-caption" x="50" y="65">
          {caption}
        </text>
      )}
    </svg>
  );
}
