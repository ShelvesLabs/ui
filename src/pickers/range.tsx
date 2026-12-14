import { useState } from "react";
import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { ShFocusable } from "../focus";
import type { ShDirection } from "../focus";
import { useShIndent } from "../provider";
import { snapToStep } from "../controls";

/** Props of {@link ShRangeRow}. */
export interface ShRangeRowProps {
  /** The setting's name. */
  label: ReactNode;
  /** A line under the name. */
  description?: ReactNode;
  /** The low and the high end. */
  value: readonly [number, number];
  /** The lowest value of the track. */
  min: number;
  /** The highest value of the track. */
  max: number;
  /** What one press moves an end by; the value snaps to it. */
  step?: number;
  /** Runs with the new `[low, high]` pair. */
  onChange: (value: [number, number]) => void;
  /** Footer text of A, which switches the end that left and right move. */
  switchLabel: string;
  /** Text of one end's value; defaults to the number. */
  formatValue?: (value: number) => string;
  /** The labels under both ends of the track; default to the formatted min and max. */
  minLabel?: ReactNode;
  /** The label under the high end. */
  maxLabel?: ReactNode;
  /** `none` leaves the labels under the track out. */
  scale?: "ends" | "none";
  /** Indent level of the row, in steps; none by default. */
  indent?: number;
  /** Dims the row and ignores input. */
  disabled?: boolean;
}

/**
 * A slider row with a low and a high end on one track. Left and right move the active end, which
 * A switches; an end stops at the other, and a press that cannot move passes on. The pointer moves
 * the nearer end.
 *
 * @example
 * <ShRangeRow label="Price" value={range} min={0} max={100} step={5} onChange={setRange} switchLabel="Switch end" />
 */
export function ShRangeRow(p: ShRangeRowProps) {
  const inherited = useShIndent();
  const level = p.indent ?? inherited;
  const [active, setActive] = useState<0 | 1>(0);
  const step = p.step ?? 1;
  const fmt = p.formatValue ?? String;
  const [low, high] = p.value;
  const share = (v: number) => (p.max > p.min ? (v - p.min) / (p.max - p.min) : 0);

  // Moves one end to `to`, held between the track's end and the other end.
  const set = (end: 0 | 1, to: number) => {
    const snapped = snapToStep(to, p.min, p.max, step);
    const next = end === 0 ? Math.min(high, snapped) : Math.max(low, snapped);
    if (next === p.value[end]) return false;
    p.onChange(end === 0 ? [next, high] : [low, next]);
    return true;
  };
  const onDirection = (dir: ShDirection) =>
    (dir === "left" || dir === "right") &&
    set(active, p.value[active] + (dir === "left" ? -step : step));
  const onTrack = (e: PointerEvent<HTMLElement>) => {
    if (p.disabled || (e.type === "pointermove" && e.buttons === 0)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const to = p.min + ((e.clientX - rect.left) / rect.width) * (p.max - p.min);
    let end = active;
    if (e.type === "pointerdown") {
      end = Math.abs(to - low) <= Math.abs(to - high) && !(low === high && to > high) ? 0 : 1;
      setActive(end);
    }
    set(end, to);
  };

  const thumb = (end: 0 | 1) => (
    <span
      className="sh-slider__thumb"
      data-sh-active={active === end ? "true" : undefined}
      data-sh-idle={active === end ? undefined : "true"}
      style={{ "--sh-fill": `${share(p.value[end]) * 100}%` } as CSSProperties}
    />
  );
  const text = `${fmt(low)} – ${fmt(high)}`;

  return (
    <ShFocusable
      className="sh-row sh-slider-row sh-range-row"
      data-sh-indent={level > 0 ? String(Math.min(level, 3)) : undefined}
      flow="horizontal"
      focusWithin
    >
      <ShFocusable
        className="sh-row__main"
        role="slider"
        aria-valuemin={p.min}
        aria-valuemax={p.max}
        aria-valuenow={p.value[active]}
        aria-valuetext={text}
        focusable
        disabled={p.disabled}
        onDirection={onDirection}
        onActivate={() => setActive(active === 0 ? 1 : 0)}
        okLabel={p.switchLabel}
      >
        <span className="sh-slider__top">
          <span className="sh-row__text">
            <span className="sh-row__label">{p.label}</span>
            {p.description ? <span className="sh-row__desc">{p.description}</span> : null}
          </span>
          <span className="sh-slider__value">{text}</span>
        </span>
        <span
          className="sh-slider__track"
          style={{ "--sh-lo": share(low), "--sh-hi": share(high) } as CSSProperties}
          onPointerDown={onTrack}
          onPointerMove={onTrack}
        >
          <span className="sh-slider__fill" />
          {thumb(0)}
          {thumb(1)}
        </span>
        {p.scale === "none" ? null : (
          <span className="sh-slider__ends" aria-hidden="true">
            <span>{p.minLabel ?? fmt(p.min)}</span>
            <span>{p.maxLabel ?? fmt(p.max)}</span>
          </span>
        )}
      </ShFocusable>
    </ShFocusable>
  );
}
