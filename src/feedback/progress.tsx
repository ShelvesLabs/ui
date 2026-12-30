import type { CSSProperties, ReactNode } from "react";
import { progressShare } from "../kernel";

/** Props of {@link ShSpinner}. */
export interface ShSpinnerProps {
  /** Accessible name; without it the spinner is hidden from assistive technology. */
  label?: string;
  /** 13, 18, 24 (the default) or 36 px. */
  size?: "xs" | "sm" | "md" | "lg";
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

/** Props of {@link ShLoading}. */
export interface ShLoadingProps {
  /** What is on its way, in words ("Loading"). */
  label: ReactNode;
}

/** What a panel or page shows while its content is on its way: a loading ring and its text. */
export function ShLoading(p: ShLoadingProps) {
  return (
    <div className="sh-loading" role="status">
      <ShSpinner size="sm" />
      <span>{p.label}</span>
    </div>
  );
}

/** Props of {@link ShProgress}. */
export interface ShProgressProps {
  /** Accessible name of the bar. */
  label: string;
  /** The operation, in small capitals above the bar ("Downloading"). */
  status?: ReactNode;
  /** The time left, at the end of the status line. */
  timeLeft?: ReactNode;
  /** Without a value the bar is indeterminate. */
  value?: number;
  /** 100 by default. @default 100 */
  max?: number;
  /** Spoken instead of the number ("3 of 10"). */
  valueText?: string;
}

/** A determinate or indeterminate progress bar, with an optional status line above it. */
export function ShProgress(p: ShProgressProps) {
  const max = p.max ?? 100;
  const known = typeof p.value === "number" && Number.isFinite(p.value);
  const [now, share] = known ? progressShare(p.value as number, max) : [undefined, 0];
  const style = known ? ({ "--sh-fill": `${share}%` } as CSSProperties) : undefined;
  const bar = (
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
  if (!p.status && !p.timeLeft) return bar;
  return (
    <span className="sh-progress-line">
      <span className="sh-progress__status">
        <span>{p.status}</span>
        {p.timeLeft ? <span className="sh-progress__time">{p.timeLeft}</span> : null}
      </span>
      {bar}
    </span>
  );
}
