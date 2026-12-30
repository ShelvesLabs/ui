import { useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent, ReactNode, RefObject } from "react";
import { ShFocusable, absorb } from "../focus";
import { ShIcon } from "../icons";
import type { ShDirection } from "../focus";
import { ShField, useTextFocus } from "./field";
import { snapToStep } from "./slider";

interface SteppedBoxProps {
  id: string;
  /** What the box shows while it is not being typed in. */
  text: string;
  /** Moves the value by one press; false when it cannot move. Without it the box is only typed
   *  in. */
  step?: (sign: -1 | 1) => boolean;
  /** Reads a typed text; false when it is not a value. */
  commit: (typed: string) => boolean;
  inputMode: "decimal" | "text";
  unit?: ReactNode;
  disabled?: boolean;
  ariaLabel?: string;
  describedBy?: string;
  /** Footer text for X, which lets the user type the value. */
  typeLabel?: string;
}

const isSide = (dir: ShDirection) => dir === "left" || dir === "right";

// Left and right change the value only once A has started editing it; until then they move to
// the next piece, as anywhere else. A or B ends the editing, and so do the focus leaving and the
// box being turned off. B is the box's own while it edits, so it closes nothing around it.
function useEditing(
  p: SteppedBoxProps,
  input: RefObject<HTMLInputElement | null>,
  type?: () => void,
) {
  const [editing, setEditing] = useState(false);
  // Turned off, the box stops editing at once, so turned on again it starts out of it.
  if (editing && p.disabled) setEditing(false);
  const toggle = () => {
    // A click or a tap that put the caret in the input is typing, not editing.
    if (input.current?.ownerDocument.activeElement === input.current) type?.();
    else setEditing((on) => !on);
  };
  const onDirection = (dir: ShDirection) => {
    if (!editing || !isSide(dir)) return false;
    p.step?.(dir === "left" ? -1 : 1);
    return true;
  };
  return {
    editing,
    onDirection,
    onActivate: toggle,
    onCancel: editing
      ? (evt?: unknown) => {
          absorb(evt as Parameters<typeof absorb>[0]);
          setEditing(false);
        }
      : undefined,
    onFocusChange: (focused: boolean) => focused || setEditing(false),
  };
}

// The props of the box's stop: a box that moves its value edits by A and types by X, one that
// only takes typing types by A.
function stopProps(
  p: SteppedBoxProps,
  edit: ReturnType<typeof useEditing>,
  type: ReturnType<typeof useTextFocus>,
) {
  if (!p.step || p.disabled) return type;
  const { editing: _, ...press } = edit;
  return { ...type, ...press, onSecondary: type.onActivate, secondaryLabel: p.typeLabel };
}

// Drawn at each side while left and right change the value.
function Arrow(p: { side: "start" | "end"; shown: boolean }) {
  if (!p.shown) return null;
  return (
    <span className="sh-stepped__arrow" data-sh-side={p.side}>
      <ShIcon name="chevron" />
    </span>
  );
}

// Enter takes the typed text and Escape drops it.
const draftKeys =
  (finish: () => void, drop: () => void) => (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") finish();
    else if (e.key === "Escape") drop();
  };

// A box that moves its value with left and right while it is being edited, and takes a typed
// value while its input has the caret. The draft lives here only while typing; the caller's value
// is shown otherwise.
export function SteppedBox(p: SteppedBoxProps) {
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const finish = () => {
    if (draft !== null) p.commit(draft);
    setDraft(null);
  };
  const shown = draft ?? p.text;
  const typed = { value: shown, onText: setDraft, onEnter: finish, onClose: finish };
  const type = useTextFocus(input, typed, p.disabled);
  const edit = useEditing(p, input, type.onActivate);
  const stop = stopProps(p, edit, type);
  const editing = edit.editing && !p.disabled;
  return (
    <ShFocusable
      className="sh-input sh-stepped"
      flow="horizontal"
      focusWithin
      disabled={p.disabled}
      data-sh-editing={editing ? "true" : undefined}
      {...stop}
    >
      <Arrow side="start" shown={editing} />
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
        onKeyDown={draftKeys(finish, () => setDraft(null))}
        onBlur={finish}
      />
      {p.unit ? <span className="sh-stepped__unit">{p.unit}</span> : null}
      <Arrow side="end" shown={editing} />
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
  /** Footer text for X, which lets the user type the value. */
  typeLabel?: string;
}

// What a field hands its box from its own texts: the name when the box stands alone, the line
// under it otherwise.
function boxTexts(p: FieldTexts) {
  return {
    id: p.id,
    disabled: p.disabled,
    typeLabel: p.typeLabel,
    ariaLabel: p.inline && typeof p.label === "string" ? p.label : undefined,
    describedBy: p.description && !p.inline ? `${p.id}-desc` : undefined,
  };
}

// Reports a value that differs from the current one; false when it is the same.
const reporter = (value: number, onChange: (next: number) => void) => (next: number) => {
  if (next === value) return false;
  onChange(next);
  return true;
};

const readNumber = (typed: string) =>
  typed.trim() === "" ? Number.NaN : Number(typed.trim().replace(",", "."));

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
  /** How much left and right move the value while it is being edited. */
  step?: number;
  /** Written after the value ("%", "GB"). */
  unit?: ReactNode;
  /** The value as the box shows it; the number itself by default. */
  formatValue?: (value: number) => string;
}

/** A number in a field's box: A starts editing it, when left and right move it, until A or B
 *  ends it; X, or a click or a tap in the box, lets the user type it. */
export function ShNumberField(p: ShNumberFieldProps) {
  const min = p.min ?? Number.NEGATIVE_INFINITY;
  const max = p.max ?? Number.POSITIVE_INFINITY;
  const step = p.step ?? 1;
  const report = reporter(p.value, p.onChange);
  const hold = (n: number) =>
    Number.isFinite(min) ? snapToStep(n, min, max, step) : Math.min(max, n);
  const box = (
    <SteppedBox
      {...boxTexts(p)}
      text={(p.formatValue ?? String)(p.value)}
      step={(sign) => report(hold(p.value + sign * step))}
      commit={(typed) => {
        const n = readNumber(typed);
        return Number.isFinite(n) && report(hold(n));
      }}
      inputMode="decimal"
      unit={p.unit}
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
  /** Minutes per left or right press while it is being edited; 15 by default. @default 15 */
  step?: number;
  /** Writes the time in the 12-hour form. */
  twelveHour?: boolean;
}

/** A time of day in a field's box: A starts editing it, when left and right move it around
 *  midnight, until A or B ends it; X, or a click or a tap in the box, lets the user type it. */
export function ShTimeField(p: ShTimeFieldProps) {
  const step = p.step ?? 15;
  const report = reporter(p.value, p.onChange);
  const box = (
    <SteppedBox
      {...boxTexts(p)}
      text={writeTime(p.value, Boolean(p.twelveHour))}
      step={(sign) => report((((p.value + sign * step) % DAY) + DAY) % DAY)}
      commit={(typed) => {
        const minutes = readTime(typed);
        return minutes !== undefined && report(minutes);
      }}
      inputMode="text"
    />
  );
  return labelled(p, box);
}
