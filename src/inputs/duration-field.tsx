import type { ReactNode } from "react";
import { ShField, SteppedBox } from "../controls";

const HOUR = 3600;
const two = (n: number) => String(n).padStart(2, "0");

function writeDuration(total: number, seconds: boolean): string {
  const hours = Math.floor(total / HOUR);
  const minutes = two(Math.floor((total % HOUR) / 60));
  return seconds ? `${hours}:${minutes}:${two(total % 60)}` : `${hours}:${minutes}`;
}

/**
 * Seconds from a typed length of time, written as the field writes it: the last part counts the
 * smallest unit shown, minutes or seconds, and each part before it the next unit up, so "90" is
 * 90 minutes and "1:30" an hour and a half. Undefined for anything else.
 */
export function readDuration(text: string, seconds = false): number | undefined {
  const parts = text.trim().split(":");
  const units = seconds ? [1, 60, HOUR] : [60, HOUR];
  if (parts.length > units.length || !parts.every((part) => /^\d+$/.test(part))) return undefined;
  if (parts.slice(1).some((part) => Number(part) > 59)) return undefined;
  return parts.reverse().reduce((sum, part, at) => sum + Number(part) * units[at], 0);
}

/** Props of {@link ShDurationField}. */
export interface ShDurationFieldProps {
  /** Id of the input; the description gets `<id>-desc`. */
  id: string;
  /** The field's name. */
  label: ReactNode;
  /** A line under the name. */
  description?: ReactNode;
  /** The length in seconds. */
  value: number;
  /** Runs with the new length in seconds. */
  onChange: (seconds: number) => void;
  /** Seconds per left or right press while it is being edited; a minute by default. */
  step?: number;
  /** The longest length, in seconds; there is none by default. */
  max?: number;
  /** Writes and reads the seconds too, as `h:mm:ss`; `h:mm` otherwise. */
  seconds?: boolean;
  /** Still a focus stop, drawn faded; the value cannot change. */
  disabled?: boolean;
  /** Footer text for X, which lets the user type the value. */
  typeLabel?: string;
}

/** A length of time in a field's box: A starts editing it, when left and right move it, never
 *  under zero, until A or B ends it; X, or a click or a tap in the box, lets the user type it.
 *
 * @example
 * <ShDurationField id="limit" label="Daily limit" value={seconds} onChange={setSeconds} max={86400} />
 */
export function ShDurationField(p: ShDurationFieldProps) {
  const max = p.max ?? Number.POSITIVE_INFINITY;
  const report = (next: number) => {
    const held = Math.min(max, Math.max(0, next));
    if (held === p.value) return false;
    p.onChange(held);
    return true;
  };
  return (
    <ShField label={p.label} description={p.description} htmlFor={p.id}>
      <SteppedBox
        id={p.id}
        text={writeDuration(p.value, Boolean(p.seconds))}
        step={(sign) => report(p.value + sign * (p.step ?? 60))}
        commit={(typed) => {
          const total = readDuration(typed, p.seconds);
          return total !== undefined && report(total);
        }}
        inputMode="text"
        disabled={p.disabled}
        typeLabel={p.typeLabel}
        describedBy={p.description ? `${p.id}-desc` : undefined}
      />
    </ShField>
  );
}
