import { useRef } from "react";
import type { ChangeEvent, KeyboardEvent, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShField, useTextFocus } from "./field";

export interface ShTextFieldProps {
  /** Id of the input; the description gets `<id>-desc`. */
  id: string;
  label: ReactNode;
  description?: ReactNode;
  value: string;
  onChange: (value: string) => void;
  /** Enter in the field. */
  onSubmit?: (value: string) => void;
  placeholder?: string;
  type?: "text" | "url";
}

/** A labelled text input; the box is a focus stop whose activation puts the caret in the input. */
export function ShTextField(p: ShTextFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const stop = useTextFocus(input);
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") p.onSubmit?.(p.value);
  };
  return (
    <ShField label={p.label} description={p.description} htmlFor={p.id}>
      <ShFocusable className="sh-input" flow="horizontal" focusWithin {...stop}>
        <input
          ref={input}
          id={p.id}
          className="sh-input__field"
          type={p.type ?? "text"}
          value={p.value}
          placeholder={p.placeholder}
          aria-describedby={p.description ? `${p.id}-desc` : undefined}
          onChange={(e: ChangeEvent<HTMLInputElement>) => p.onChange(e.target.value)}
          onKeyDown={onKeyDown}
        />
      </ShFocusable>
    </ShField>
  );
}
