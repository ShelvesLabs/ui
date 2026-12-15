import type { CSSProperties, ReactNode } from "react";

const held = (level: number) => Math.min(1, Math.max(0, Number.isFinite(level) ? level : 0));
const percent = (level: number) => Math.round(held(level) * 100);

/** Props of {@link ShLevelIndicator}. */
export interface ShLevelIndicatorProps {
  /** Between 0 and 1. */
  level: number;
  /** Names the indicator with its percentage ("Battery"). */
  label: string;
  /** At or under it the fill takes the warning tone; 0.2 by default. @default 0.2 */
  low?: number;
  /** Draws a bolt over the fill. */
  charging?: boolean;
  /** Writes the percentage beside it, in the caller's words ("80%"). */
  text?: ReactNode;
}

/** A level drawn as a battery: a body with a cap and a fill at its share. */
export function ShLevelIndicator(p: ShLevelIndicatorProps) {
  const lowNow = held(p.level) <= (p.low ?? 0.2);
  return (
    <span className="sh-level">
      <span
        className="sh-level__body"
        role="img"
        aria-label={`${p.label}: ${percent(p.level)}%`}
        data-sh-tone={lowNow ? "warning" : "ok"}
        style={{ "--sh-share": `${percent(p.level)}%` } as CSSProperties}
      >
        <span className="sh-level__fill" />
        {p.charging ? <span className="sh-level__bolt" /> : null}
      </span>
      {p.text ? <span className="sh-level__text">{p.text}</span> : null}
    </span>
  );
}

/** Props of {@link ShLevelMeter}. */
export interface ShLevelMeterProps {
  /** Between 0 and 1, as the caller last measured it. */
  level: number;
  /** Accessible name of the meter. */
  label: string;
  /** How many segments; 10 by default. @default 10 */
  segments?: number;
}

/** A live level as a row of segments lit up to it, the top fifth in the warning tone. */
export function ShLevelMeter(p: ShLevelMeterProps) {
  const count = Math.max(2, p.segments ?? 10);
  const lit = Math.round(held(p.level) * count);
  return (
    <span
      className="sh-level-meter"
      role="meter"
      aria-label={p.label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent(p.level)}
    >
      {Array.from({ length: count }, (_, at) => (
        <span
          key={at}
          className="sh-level-meter__part"
          data-sh-lit={at < lit ? (at >= count * 0.8 ? "warning" : "true") : undefined}
        />
      ))}
    </span>
  );
}
