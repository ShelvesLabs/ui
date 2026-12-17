import { ShFocusable } from "../focus";
import type { ShDirection } from "../focus";

/** Props of {@link ShRating}. */
export interface ShRatingProps {
  /** How many marks are filled, from 0 to `count`. */
  value: number;
  /** Without it, the rating is read-only: an image named by `valueText`. */
  onChange?: (value: number) => void;
  /** How many marks; 5 by default. @default 5 */
  count?: number;
  /** Accessible name ("Your rating"). */
  label: string;
  /** The value in words ("3 of 5"). */
  valueText: string;
  /** Ignores input; the marks look dimmed. */
  disabled?: boolean;
}

const STAR = "M12 2.6l2.5 6.6 7 .3-5.5 4.4 1.9 6.8-5.9-3.9-5.9 3.9 1.9-6.8-5.5-4.4 7-.3z";

/** A row of marks filled up to the value; left and right change it by one. */
export function ShRating(p: ShRatingProps) {
  const count = p.count ?? 5;
  const set = (next: number) => {
    if (!p.onChange || p.disabled || next < 0 || next > count || next === p.value) return false;
    p.onChange(next);
    return true;
  };
  const marks = Array.from({ length: count }, (_, at) => (
    <svg
      key={at}
      className="sh-rating__mark"
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-sh-on={at < p.value ? "true" : undefined}
      onClick={p.onChange ? () => set(at + 1) : undefined}
    >
      <path d={STAR} />
    </svg>
  ));
  if (!p.onChange) {
    return (
      <span className="sh-rating" role="img" aria-label={p.valueText}>
        {marks}
      </span>
    );
  }
  return (
    <ShFocusable
      className="sh-rating"
      role="slider"
      aria-label={p.label}
      aria-valuemin={0}
      aria-valuemax={count}
      aria-valuenow={p.value}
      aria-valuetext={p.valueText}
      focusable
      disabled={p.disabled}
      onDirection={(dir: ShDirection) =>
        (dir === "left" || dir === "right") && set(p.value + (dir === "left" ? -1 : 1))
      }
    >
      {marks}
    </ShFocusable>
  );
}
