import { useRef } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import { ShFocusable } from "../focus";
import { ShIcon } from "../icons";
import { ShCircleButton } from "./actions";
import { useTextFocus } from "./field";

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

/** Search input with icon and optional clear button (sidecar search, Add rule). The field is a
 *  focus stop of its own; `OK` on it puts the caret in the input. */
export function ShSearchField(p: ShSearchFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const stop = useTextFocus(input);
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && p.onSubmit) p.onSubmit(p.value);
    if (e.key === "Escape" && p.value) {
      e.stopPropagation();
      p.onChange("");
    }
  };
  const showClear = Boolean(p.clearLabel && p.value);
  return (
    <ShFocusable className="sh-search" flow="horizontal" focusWithin {...stop}>
      <ShIcon name="search" className="sh-search__icon" />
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
