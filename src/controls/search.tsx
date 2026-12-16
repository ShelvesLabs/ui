import { useRef } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import { ShFocusable } from "../focus";
import { ShIcon } from "../icons";
import { ShCircleButton } from "./actions";
import { useLeaveInput, useTextFocus } from "./field";

/** Props of {@link ShSearchField}. */
export interface ShSearchFieldProps {
  /** The text in the field. */
  value: string;
  /**
   * Gets the text as it changes; also called with an empty string by the clear button and Escape.
   */
  onChange: (value: string) => void;
  /** Accessible name of the input ("Search toggles"). */
  label: string;
  /** Shown while the field is empty. */
  placeholder?: string;
  /** Enter in the field. */
  onSubmit?: (value: string) => void;
  /** Shows a clear button while there is text; needs its accessible name. */
  clearLabel?: string;
  /** The input's id, for a label that points to it. */
  id?: string;
}

/** Search input with icon and optional clear button (sidecar search, Add rule). The box has no
 *  focus stop of its own: the input's is one, `OK` on it puts the caret in the input, and the
 *  clear button is the other. */
export function ShSearchField(p: ShSearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const field = useRef<HTMLElement>(null);
  const submit = () => p.onSubmit?.(p.value);
  const stop = useTextFocus(input, { value: p.value, onText: p.onChange, onEnter: submit });
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") submit();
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
