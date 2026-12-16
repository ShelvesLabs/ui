import { useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent, ReactNode } from "react";
import { ShFocusable } from "../focus";
import type { ShDirection } from "../focus";
import { ShField, useTextFocus } from "./field";
import { snapToStep } from "./slider";

interface SteppedBoxProps {
  id: string;
  /** What the box shows while it is not being typed in. */
  text: string;
  /** Moves the value one step; false when it cannot move, so the press passes on. */
  step: (sign: -1 | 1) => boolean;
  /** Reads a typed text; false when it is not a value. */
  commit: (typed: string) => boolean;
  inputMode: "decimal" | "text";
  unit?: ReactNode;
  disabled?: boolean;
  ariaLabel?: string;
  describedBy?: string;
}

// A box that steps its value with left and right and takes a typed value while its input has
// the caret. The draft lives here only while typing; the caller's value is shown otherwise.
export function SteppedBox(p: SteppedBoxProps) {
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const onDirection = (dir: ShDirection) => {
    if (p.disabled || draft !== null || (dir !== "left" && dir !== "right")) return false;
    return p.step(dir === "left" ? -1 : 1);
  };
  const finish = () => {
    if (draft !== null) p.commit(draft);
    setDraft(null);
  };
  const shown = draft ?? p.text;
  const typed = { value: shown, onText: setDraft, onEnter: finish, onClose: finish };
  const stop = useTextFocus(input, typed, p.disabled);
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") finish();
    else if (e.key === "Escape") setDraft(null);
  };
  return (
    <ShFocusable
      className="sh-input sh-stepped"
      flow="horizontal"
      focusWithin
      disabled={p.disabled}
      onDirection={onDirection}
      {...stop}
    >
      <input
        ref={input}
        id={p.id}
        className="sh-input__field"
        inputMode={p.inputMode}
        value={shown}
        disabled={p.disabled}
        aria-label={p.ariaLabel}
        aria-describedby={p.describedBy}
        onChange={(e: ChangeEvent<HTMLInputElement>) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onBlur={finish}
      />
      {p.unit ? <span className="sh-stepped__unit">{p.unit}</span> : null}
    </ShFocusable>
  );
}

interface FieldTexts {
  /** Id of the input; the description gets `<id>-desc`. */
  id: string;
  /** The field's name, above the box. */
  label: ReactNode;
  /** A line under the box. */
  description?: ReactNode;
  /** Without a visible label: the box alone, named by this text. */
  inline?: boolean;
  /** Turns the field off: it stays on show, and its value cannot change. */
  disabled?: boolean;
}

function labelled(p: FieldTexts, box: ReactNode) {
  if (p.inline) return box;
  return (
    <ShField label={p.label} description={p.description} htmlFor={p.id}>
      {box}
    </ShField>
  );
}

/** Props of {@link ShNumberField}. */
export interface ShNumberFieldProps extends FieldTexts {
  /** The current number. */
  value: number;
  /** Gets the new number, kept within `min` and `max`. */
  onChange: (value: number) => void;
  /** The lowest value; unbounded when omitted. */
  min?: number;
  /** The highest value; unbounded when omitted. */
  max?: number;
  /** How much left and right move the value. */
  step?: number;
  /** Written after the value ("%", "GB"). */
  unit?: ReactNode;
  /** The value as the box shows it; the number itself by default. */
  formatValue?: (value: number) => string;
}

/** A number in a field's box: left and right step it, and activation lets the user type it. */
export function ShNumberField(p: ShNumberFieldProps) {
  const min = p.min ?? Number.NEGATIVE_INFINITY;
  const max = p.max ?? Number.POSITIVE_INFINITY;
  const step = p.step ?? 1;
  const report = (next: number) => {
    if (next === p.value) return false;
    p.onChange(next);
    return true;
  };
  const hold = (n: number) =>
    Number.isFinite(min) ? snapToStep(n, min, max, step) : Math.min(max, n);
  const box = (
    <SteppedBox
      id={p.id}
      text={p.formatValue ? p.formatValue(p.value) : String(p.value)}
      step={(sign) => report(hold(p.value + sign * step))}
      commit={(typed) => {
        const n = Number(typed.trim().replace(",", "."));
        return typed.trim() !== "" && Number.isFinite(n) && report(hold(n));
      }}
      inputMode="decimal"
      unit={p.unit}
      disabled={p.disabled}
      ariaLabel={p.inline && typeof p.label === "string" ? p.label : undefined}
      describedBy={p.description && !p.inline ? `${p.id}-desc` : undefined}
    />
  );
  return labelled(p, box);
}

const DAY = 24 * 60;

/** Minutes since midnight from "HH:MM", or "h:MM AM" in the 12-hour form; undefined otherwise. */
export function readTime(text: string): number | undefined {
  const m = /^\s*(\d{1,2}):(\d{2})\s*([ap]\.?m\.?)?\s*$/i.exec(text);
  if (!m) return undefined;
  let hours = Number(m[1]);
  const minutes = Number(m[2]);
  if (minutes > 59) return undefined;
  if (m[3]) {
    if (hours < 1 || hours > 12) return undefined;
    hours = (hours % 12) + (/^p/i.test(m[3]) ? 12 : 0);
  } else if (hours > 23) return undefined;
  return hours * 60 + minutes;
}

function writeTime(minutes: number, twelve: boolean): string {
  const h = Math.floor(minutes / 60);
  const mm = String(minutes % 60).padStart(2, "0");
  if (!twelve) return `${String(h).padStart(2, "0")}:${mm}`;
  return `${h % 12 || 12}:${mm} ${h < 12 ? "AM" : "PM"}`;
}

/** Props of {@link ShTimeField}. */
export interface ShTimeFieldProps extends FieldTexts {
  /** Minutes since midnight. */
  value: number;
  /** Gets the new time as minutes since midnight, from 0 to 1439. */
  onChange: (minutes: number) => void;
  /** Minutes per left or right press; 15 by default. @default 15 */
  step?: number;
  /** Writes the time in the 12-hour form. */
  twelveHour?: boolean;
}

/** A time of day in a field's box: left and right move it around midnight, and activation lets
 *  the user type it. */
export function ShTimeField(p: ShTimeFieldProps) {
  const step = p.step ?? 15;
  const report = (next: number) => {
    if (next === p.value) return false;
    p.onChange(next);
    return true;
  };
  const box = (
    <SteppedBox
      id={p.id}
      text={writeTime(p.value, Boolean(p.twelveHour))}
      step={(sign) => report((((p.value + sign * step) % DAY) + DAY) % DAY)}
      commit={(typed) => {
        const minutes = readTime(typed);
        return minutes !== undefined && report(minutes);
      }}
      inputMode="text"
      disabled={p.disabled}
      ariaLabel={p.inline && typeof p.label === "string" ? p.label : undefined}
      describedBy={p.description && !p.inline ? `${p.id}-desc` : undefined}
    />
  );
  return labelled(p, box);
}
