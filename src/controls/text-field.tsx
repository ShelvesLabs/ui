import { useRef } from "react";
import type { ChangeEvent, KeyboardEvent, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShField, useTextFocus } from "./field";

interface TextFieldBase {
  /** Id of the input; the description gets `<id>-desc`. */
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** Enter in the field. */
  onSubmit?: (value: string) => void;
  placeholder?: string;
  type?: "text" | "url";
}

/** A labelled field, or with `inline` the box alone for a value inside a row or a sentence, named
 *  by `label` and as wide as `width` (px). */
export type ShTextFieldProps = TextFieldBase &
  (
    | { inline?: false; label: ReactNode; description?: ReactNode }
    | { inline: true; label: string; width?: number }
  );

/** A text input whose box is a focus stop; activating the box puts the caret in the input. */
export function ShTextField(p: ShTextFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const stop = useTextFocus(input);
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") p.onSubmit?.(p.value);
  };
  const description = p.inline ? undefined : p.description;
  const box = (
    <ShFocusable
      className="sh-input"
      flow="horizontal"
      focusWithin
      style={p.inline && p.width ? { width: `${p.width}px` } : undefined}
      {...stop}
    >
      <input
        ref={input}
        id={p.id}
        className="sh-input__field"
        type={p.type ?? "text"}
        value={p.value}
        placeholder={p.placeholder}
        aria-label={p.inline ? p.label : undefined}
        aria-describedby={description ? `${p.id}-desc` : undefined}
        onChange={(e: ChangeEvent<HTMLInputElement>) => p.onChange(e.target.value)}
        onKeyDown={onKeyDown}
      />
    </ShFocusable>
  );
  if (p.inline) return box;
  return (
    <ShField label={p.label} description={description} htmlFor={p.id}>
      {box}
    </ShField>
  );
}
