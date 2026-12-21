/** Props of {@link ShLiveCount}. */
export interface ShLiveCountProps {
  /** How many play now; without it nothing is drawn. */
  count?: number;
  /** What the number counts, for assistive technology and as a tooltip ("Playing now"). */
  label: string;
  /** Which way the number goes, as the caller worked it out; no arrow without it. */
  trend?: "up" | "down" | "steady";
  /** The language the number is written in; the document's by default. */
  locale?: string;
  /** Writes the number; a short form ("4.5K") by default. */
  format?: (count: number) => string;
}

const ARROWS = { up: "▲", down: "▼", steady: "■" } as const;

function shortForm(count: number, locale: string | undefined): string {
  try {
    return new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(
      count,
    );
  } catch {
    return String(count);
  }
}

/**
 * A small mark of how many people play something right now: a live dot, the number in a short form
 * and, when the caller gives one, an arrow for where it goes. Not a focus stop; it sits in a row, a
 * card or a header. The number comes from the caller; the mark asks for nothing itself.
 */
export function ShLiveCount(p: ShLiveCountProps) {
  if (p.count === undefined || !Number.isFinite(p.count) || p.count < 0) return null;
  const text = p.format ? p.format(p.count) : shortForm(p.count, p.locale);
  return (
    <span
      className="sh-live-count"
      data-sh-trend={p.trend}
      role="img"
      aria-label={`${p.label}: ${text}`}
      title={p.label}
    >
      <span className="sh-live-count__dot" aria-hidden="true" />
      <span className="sh-live-count__value" aria-hidden="true">
        {text}
      </span>
      {p.trend ? (
        <span className="sh-live-count__trend" aria-hidden="true">
          {ARROWS[p.trend]}
        </span>
      ) : null}
    </span>
  );
}
