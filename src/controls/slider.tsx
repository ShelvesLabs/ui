import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { ShFocusable } from "../focus";
import type { ShDirection } from "../focus";
import { callerContent, setOnly, textOrNone, useLent, useShIndent } from "../provider";
import { cx } from "../kernel";
import { thinLine } from "./row";

/** A labelled stop of a slider. */
export interface ShSliderMark {
  /** Where the stop sits, within the slider's range. */
  value: number;
  /** The text under the stop. */
  label: ReactNode;
}

/** Props of {@link ShSliderRow}. */
export interface ShSliderRowProps {
  /** The library's own piece, even where the host's port holds the client's. */
  own?: boolean;
  /** The row's title. */
  label: ReactNode;
  /** A line under the title. */
  description?: ReactNode;
  /** Drawn before the track, which gets shorter by its width. */
  icon?: ReactNode;
  /** The current value, from `min` to `max`. */
  value: number;
  /** The lowest value. */
  min: number;
  /** The highest value. */
  max: number;
  /** The distance between values; any value in range when omitted. */
  step?: number;
  /** Gets the new value, snapped to `step`. */
  onChange: (value: number) => void;
  /** Text of the value on the first line (e.g. "120%"); defaults to the number. */
  formatValue?: (value: number) => string;
  /** The value in a box at the end of the first line instead of plain text. */
  valueBox?: boolean;
  /** Labelled stops under the track in place of the ends; the value snaps to them and a press
   *  moves from one to the next. */
  marks?: ReadonlyArray<ShSliderMark>;
  /** A value marked on the track by a short line, such as the default. */
  defaultMark?: number;
  /** The value `SECONDARY` sets back, with `resetLabel` as its footer text. */
  defaultValue?: number;
  /** Footer text for the press that sets `defaultValue` back. */
  resetLabel?: string;
  /** The line under the row, as a row's. */
  line?: "thin" | "thick" | "none" | "top";
  /** The labels under both ends of the track, by default; `none` leaves them out. */
  scale?: "ends" | "none";
  /** The labels under both ends of the track; default to the formatted min and max. */
  minLabel?: ReactNode;
  /** The label under the end of the track; the formatted `max` by default. */
  maxLabel?: ReactNode;
  /** `inline` draws the track at the row's end, between the label and the value, with no ends or
   *  marks under it. */
  layout?: "inline";
  /** Separate focus targets after the row (the eye that pins it to the QAM). */
  after?: ReactNode;
  /** Nesting level; defaults to the level set by a parent toggle row. */
  indent?: number;
  /** The slider runs nothing. */
  disabled?: boolean;
  /** Added to the row. */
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

function nearest(marks: ReadonlyArray<ShSliderMark>, value: number): number {
  return marks.reduce(
    (best, mark) => (Math.abs(mark.value - value) < Math.abs(best - value) ? mark.value : best),
    marks[0].value,
  );
}

// The marks come sorted, so the first one past the value is the next; none past an end.
function nextMark(marks: ReadonlyArray<ShSliderMark>, value: number, dir: -1 | 1) {
  const values = marks.map((m) => m.value);
  return dir > 0 ? values.find((v) => v > value) : values.reverse().find((v) => v < value);
}

const at = (share: number) => ({ "--sh-at": share }) as CSSProperties;

// The client's slider shows neither the value's text, nor marks, ends or a default.
const SLIDER_TAKES = "label description icon value min max step onChange disabled indent line";

function sliderProps(p: ShSliderRowProps) {
  const plain =
    typeof p.label === "string" &&
    textOrNone(p.description) &&
    thinLine(p.line) &&
    setOnly(p, SLIDER_TAKES);
  if (!plain) return undefined;
  return {
    label: p.label,
    description: p.description,
    icon: p.icon && callerContent(p.icon),
    value: p.value,
    min: p.min,
    max: p.max,
    step: p.step ?? 1,
    disabled: p.disabled,
    onChange: p.onChange,
  };
}

/**
 * A slider row: the label and the value on one line, an optional icon and the track, then the end
 * labels or the marks under it. Left and right move one step, or to the next mark; at either end
 * the press passes on, so focus can reach the next control. The pointer drags the track. The
 * client's slider row when the host lends it and the row asks for none of the library's value
 * text, marks, ends or default.
 */
export function ShSliderRow(p: ShSliderRowProps) {
  return useLent("row", "controls.SliderRow", sliderProps(p), <OwnSliderRow {...p} />, p.indent);
}

function OwnSliderRow(p: ShSliderRowProps) {
  const inherited = useShIndent();
  const level = p.indent ?? inherited;
  const step = p.step ?? 1;
  const marks = p.marks?.length ? [...p.marks].sort((a, b) => a.value - b.value) : undefined;
  const fmt = p.formatValue ?? ((v: number) => String(v));
  const share = (v: number) => fraction(v, p.min, p.max);
  const pct = Math.round(share(p.value) * 1000) / 10;

  const commit = (next: number) => {
    if (next === p.value) return false;
    p.onChange(next);
    return true;
  };
  const snap = (raw: number) => (marks ? nearest(marks, raw) : snapToStep(raw, p.min, p.max, step));
  const onDirection = (dir: ShDirection) => {
    if (dir !== "left" && dir !== "right") return false;
    const sign = dir === "left" ? -1 : 1;
    if (!marks) return commit(snap(p.value + sign * step));
    const next = nextMark(marks, p.value, sign);
    return next !== undefined && commit(next);
  };
  const onTrack = (e: PointerEvent<HTMLElement>) => {
    if (p.disabled || (e.type === "pointermove" && e.buttons === 0)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    commit(snap(p.min + ((e.clientX - rect.left) / rect.width) * (p.max - p.min)));
  };

  const under =
    p.layout === "inline" ? null : marks ? (
      <span className="sh-slider__marks" aria-hidden="true">
        {marks.map((mark) => (
          <span key={mark.value} className="sh-slider__mark" style={at(share(mark.value))}>
            {mark.label}
          </span>
        ))}
      </span>
    ) : p.scale === "none" ? null : (
      <span className="sh-slider__ends" aria-hidden="true">
        <span>{p.minLabel ?? fmt(p.min)}</span>
        <span>{p.maxLabel ?? fmt(p.max)}</span>
      </span>
    );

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
      onSecondary={
        p.defaultValue === undefined || p.disabled
          ? undefined
          : () => commit(p.defaultValue as number)
      }
      secondaryLabel={p.resetLabel}
    >
      <span className="sh-slider__top">
        <span className="sh-row__text">
          <span className="sh-row__label">{p.label}</span>
          {p.description ? <span className="sh-row__desc">{p.description}</span> : null}
        </span>
        <span className={cx("sh-slider__value", p.valueBox && "sh-slider__box")}>
          {fmt(p.value)}
        </span>
      </span>
      {p.icon ? <span className="sh-slider__icon">{p.icon}</span> : null}
      <span
        className="sh-slider__track"
        style={{ "--sh-fill": `${pct}%` } as CSSProperties}
        onPointerDown={onTrack}
        onPointerMove={onTrack}
      >
        <span className="sh-slider__fill" />
        {p.defaultMark !== undefined ? (
          <span className="sh-slider__default" style={at(share(p.defaultMark))} />
        ) : null}
        <span className="sh-slider__thumb" />
      </span>
      {under}
    </ShFocusable>
  );

  return (
    <ShFocusable
      className={cx("sh-row sh-slider-row", p.className)}
      data-sh-indent={level > 0 ? String(Math.min(level, 3)) : undefined}
      data-sh-marks={marks && p.layout !== "inline" ? "true" : undefined}
      data-sh-layout={p.layout}
      data-sh-line={p.line && p.line !== "thin" ? p.line : undefined}
      flow="horizontal"
      focusWithin
    >
      {main}
      {p.after ? <span className="sh-row__after">{p.after}</span> : null}
    </ShFocusable>
  );
}
