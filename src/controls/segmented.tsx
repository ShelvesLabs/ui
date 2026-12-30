import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { ShFocusable, focusElement, hasFocusTarget } from "../focus";
import type { ShDirection } from "../focus";
import { useSh } from "../provider";

/** One option of {@link ShSegmented}. */
export interface ShSegmentedOption<T extends string> {
  /** The value reported when the option is chosen. */
  value: T;
  /** The option's text. */
  label: ReactNode;
  /** Drawn before the label. */
  icon?: ReactNode;
  /** Accessible name when `label` is not plain text. */
  ariaLabel?: string;
  /** Cannot be chosen. */
  disabled?: boolean;
}

/** Props of {@link ShSegmented}. */
export interface ShSegmentedProps<T extends string> {
  /** 2 to 4 options; longer lists belong in a dropdown. */
  options: ReadonlyArray<ShSegmentedOption<T>>;
  /** The chosen option's value. */
  value: T;
  /** Gets the value of the option chosen. */
  onChange: (value: T) => void;
  /** Accessible name of the group. */
  ariaLabel: string;
  /** Disables the whole group. */
  disabled?: boolean;
  /** The chosen option, or the first one, takes the focus once when the group mounts. */
  autoFocus?: boolean;
}

function neighbor<T extends string>(
  options: ReadonlyArray<ShSegmentedOption<T>>,
  from: number,
  step: number,
): number {
  for (let i = from + step; i >= 0 && i < options.length; i += step) {
    if (!options[i].disabled) return i;
  }
  return -1;
}

const STEP: Partial<Record<ShDirection, number>> = { left: -1, right: 1 };

/**
 * One choice among 2 to 4 options. With the host's focus target the D-pad moves focus and A selects;
 * without it, the arrows select, as in a radio group.
 */
export function ShSegmented<T extends string>(props: ShSegmentedProps<T>) {
  const { ui } = useSh();
  const refs = useRef<Array<HTMLElement | null>>([]);
  const fallback = !hasFocusTarget(ui);
  const selectedIndex = props.options.findIndex((o) => o.value === props.value);

  useEffect(() => {
    if (props.autoFocus) focusElement(ui, refs.current[Math.max(selectedIndex, 0)]);
  }, []);

  const select = (index: number, moveFocus: boolean) => {
    const option = props.options[index];
    if (!option || option.disabled || props.disabled) return;
    if (option.value !== props.value) props.onChange(option.value);
    if (moveFocus) refs.current[index]?.focus();
  };

  const arrowHandler = (index: number) => (dir: ShDirection) => {
    const step = STEP[dir];
    if (!step) return false;
    const next = neighbor(props.options, index, step);
    if (next >= 0) select(next, true);
    return true;
  };

  return (
    <ShFocusable
      className="sh-segmented"
      role="radiogroup"
      aria-label={props.ariaLabel}
      flow="horizontal"
    >
      {props.options.map((option, index) => {
        const checked = index === selectedIndex;
        const rovingIndex = checked || (selectedIndex < 0 && index === 0) ? 0 : -1;
        return (
          <ShFocusable
            key={option.value}
            as="button"
            role="radio"
            className="sh-segmented__opt"
            aria-checked={checked}
            aria-label={option.ariaLabel}
            disabled={option.disabled || props.disabled}
            tabIndex={fallback ? rovingIndex : undefined}
            elementRef={(el) => {
              refs.current[index] = el;
            }}
            onActivate={() => select(index, false)}
            onDirection={fallback ? arrowHandler(index) : undefined}
          >
            {option.icon}
            {option.label}
          </ShFocusable>
        );
      })}
    </ShFocusable>
  );
}
