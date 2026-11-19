import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { ShFocusable } from "../focus";
import type { ShDirection } from "../focus";
import { useShIndent } from "../provider";
import { cx } from "../kernel";

export interface ShSliderRowProps {
  label: ReactNode;
  description?: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  /** Text of the value on the first line (e.g. "120%"); defaults to the number. */
  formatValue?: (value: number) => string;
  /** The marks under both ends of the track; default to the formatted min and max. */
  minLabel?: ReactNode;
  maxLabel?: ReactNode;
  /** Separate focus targets after the row (the eye that pins it to the QAM). */
  after?: ReactNode;
  indent?: number;
  disabled?: boolean;
  className?: string;
}

/** Clamps to [min, max] and snaps to the step grid that starts at min. */
export function snapToStep(value: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, value));
  if (step <= 0) return clamped;
  const snapped = min + Math.round((clamped - min) / step) * step;
  const decimals = (String(step).split(".")[1] ?? "").length;
  return Math.min(max, Number(snapped.toFixed(decimals)));
}

function fraction(value: number, min: number, max: number): number {
  return max > min ? (Math.min(max, Math.max(min, value)) - min) / (max - min) : 0;
}

/**
 * A slider row: the label and the value on one line, the track, then the end marks under it. Left
 * and right move one step; at either end the press passes on, so focus can reach the next control.
 * The pointer drags the track.
 */
export function ShSliderRow(p: ShSliderRowProps) {
  const inherited = useShIndent();
  const level = p.indent ?? inherited;
  const step = p.step ?? 1;
  const fmt = p.formatValue ?? ((v: number) => String(v));
  const pct = Math.round(fraction(p.value, p.min, p.max) * 1000) / 10;

  const commit = (raw: number) => {
    const next = snapToStep(raw, p.min, p.max, step);
    if (next === p.value) return false;
    p.onChange(next);
    return true;
  };
  const onDirection = (dir: ShDirection) => {
    if (dir !== "left" && dir !== "right") return false;
    return commit(p.value + (dir === "left" ? -step : step));
  };
  const onTrack = (e: PointerEvent<HTMLElement>) => {
    if (p.disabled || (e.type === "pointermove" && e.buttons === 0)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    commit(p.min + ((e.clientX - rect.left) / rect.width) * (p.max - p.min));
  };

  const main = (
    <ShFocusable
      className="sh-row__main"
      role="slider"
      aria-valuemin={p.min}
      aria-valuemax={p.max}
      aria-valuenow={p.value}
      aria-valuetext={fmt(p.value)}
      focusable
      disabled={p.disabled}
      onDirection={onDirection}
    >
      <span className="sh-slider__top">
        <span className="sh-row__text">
          <span className="sh-row__label">{p.label}</span>
          {p.description ? <span className="sh-row__desc">{p.description}</span> : null}
        </span>
        <span className="sh-slider__value">{fmt(p.value)}</span>
      </span>
      <span
        className="sh-slider__track"
        style={{ "--sh-fill": `${pct}%` } as CSSProperties}
        onPointerDown={onTrack}
        onPointerMove={onTrack}
      >
        <span className="sh-slider__fill" />
        <span className="sh-slider__thumb" />
      </span>
      <span className="sh-slider__ends" aria-hidden="true">
        <span>{p.minLabel ?? fmt(p.min)}</span>
        <span>{p.maxLabel ?? fmt(p.max)}</span>
      </span>
    </ShFocusable>
  );

  return (
    <ShFocusable
      className={cx("sh-row sh-slider-row", p.className)}
      data-sh-indent={level > 0 ? String(Math.min(level, 3)) : undefined}
      flow="horizontal"
      focusWithin
    >
      {main}
      {p.after ? <span className="sh-row__after">{p.after}</span> : null}
    </ShFocusable>
  );
}
