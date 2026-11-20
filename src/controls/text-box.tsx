import { useRef } from "react";
import type { ChangeEvent } from "react";
import { ShFocusable } from "../focus";
import { useTextFocus } from "./field";

export interface ShTextBoxProps {
  value: string;
  onChange: (value: string) => void;
  /** Accessible name of the text. */
  label: string;
  placeholder?: string;
  id?: string;
}

/** Text on several lines: one line tall at first, growing with the text; Enter starts a line.
 *  The box is the focus stop, and activating it puts the caret in the text. */
export function ShTextBox(p: ShTextBoxProps) {
  const text = useRef<HTMLTextAreaElement>(null);
  const stop = useTextFocus(text);
  return (
    <ShFocusable className="sh-textbox" focusWithin {...stop}>
      <textarea
        ref={text}
        id={p.id}
        className="sh-textbox__input"
        rows={1}
        value={p.value}
        placeholder={p.placeholder}
        aria-label={p.label}
        onChange={(e: ChangeEvent<HTMLTextAreaElement>) => p.onChange(e.target.value)}
      />
    </ShFocusable>
  );
}
