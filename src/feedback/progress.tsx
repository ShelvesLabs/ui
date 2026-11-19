import type { CSSProperties } from "react";
import { progressShare } from "../kernel";

export interface ShSpinnerProps {
  /** Accessible name; without it the spinner is hidden from assistive technology. */
  label?: string;
  size?: "sm" | "md" | "lg";
}

/** A loading ring that turns through CSS alone and stands still under reduced motion. */
export function ShSpinner(p: ShSpinnerProps) {
  return (
    <span
      className="sh-spinner"
      data-sh-size={p.size && p.size !== "md" ? p.size : undefined}
      role={p.label ? "progressbar" : undefined}
      aria-label={p.label}
      aria-hidden={p.label ? undefined : true}
    />
  );
}

export interface ShProgressProps {
  /** Accessible name of the bar. */
  label: string;
  /** Without a value the bar is indeterminate. */
  value?: number;
  /** 100 by default. */
  max?: number;
  /** Spoken instead of the number ("3 of 10"). */
  valueText?: string;
}

/** A determinate or indeterminate progress bar. */
export function ShProgress(p: ShProgressProps) {
  const max = p.max ?? 100;
  const known = typeof p.value === "number" && Number.isFinite(p.value);
  const [now, share] = known ? progressShare(p.value as number, max) : [undefined, 0];
  const style = known ? ({ "--sh-fill": `${share}%` } as CSSProperties) : undefined;
  return (
    <span
      className="sh-progress"
      role="progressbar"
      aria-label={p.label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={now}
      aria-valuetext={known ? p.valueText : undefined}
      data-sh-indeterminate={known ? undefined : "true"}
      style={style}
    >
      <span className="sh-progress__fill" />
    </span>
  );
}
