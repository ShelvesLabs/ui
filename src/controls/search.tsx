import { useRef } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import { ShFocusable } from "../focus";
import { ShIcon } from "../icons";
import { ShCircleButton } from "./actions";
import { useLeaveInput, useTextFocus } from "./field";

export interface ShSearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** Accessible name of the input ("Search toggles"). */
  label: string;
  placeholder?: string;
  /** Enter in the field. */
  onSubmit?: (value: string) => void;
  /** Shows a clear button while there is text; needs its accessible name. */
  clearLabel?: string;
  id?: string;
}

/** Search input with icon and optional clear button (sidecar search, Add rule). The box has no
 *  focus stop of its own: the input's is one, `OK` on it puts the caret in the input, and the
 *  clear button is the other. */
export function ShSearchField(p: ShSearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLElement>(null);
  const stop = useTextFocus(input);
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") p.onSubmit?.(p.value);
    else if (e.key === "Escape" && p.value) {
      e.stopPropagation();
      p.onChange("");
    }
  };
  const leaveInput = useLeaveInput(input, field);
  const showClear = Boolean(p.clearLabel && p.value);
  return (
    <ShFocusable className="sh-search" flow="horizontal" focusWithin>
      <ShIcon name="search" className="sh-search__icon" />
      <ShFocusable
        className="sh-search__field"
        elementRef={field}
        onDirection={leaveInput}
        {...stop}
      >
        <input
          ref={input}
          id={p.id}
          className="sh-search__input"
          type="search"
          aria-label={p.label}
          placeholder={p.placeholder}
          value={p.value}
          onChange={(e: ChangeEvent<HTMLInputElement>) => p.onChange(e.target.value)}
          onKeyDown={onKeyDown}
        />
      </ShFocusable>
      {showClear ? (
        <ShCircleButton
          icon={<ShIcon name="close" />}
          label={p.clearLabel as string}
          onActivate={() => p.onChange("")}
        />
      ) : null}
    </ShFocusable>
  );
}
