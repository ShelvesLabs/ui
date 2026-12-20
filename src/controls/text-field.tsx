import { useRef } from "react";
import type { ChangeEvent, KeyboardEvent, ReactNode } from "react";
import { ShFocusable, useShFocusAtMount } from "../focus";
import { setOnly, useLent } from "../provider";
import { ShField, useTextFocus } from "./field";

interface TextFieldBase {
  /** Id of the input; the description gets `<id>-desc`. */
  id: string;
  /** The text in the field. */
  value: string;
  /** Each edit, with the whole new text. */
  onChange: (value: string) => void;
  /** Enter in the field. */
  onSubmit?: (value: string) => void;
  /** Shown faded while the field is empty. */
  placeholder?: string;
  /** `url` asks the keyboard for an address; `text` by default. @default "text" */
  type?: "text" | "url";
  /** The box takes the focus once, when it mounts. */
  autoFocus?: boolean;
  /** Still a focus stop, drawn faded; nothing goes into the input. */
  disabled?: boolean;
  /** The library's own piece, even where the host's port holds the client's. */
  own?: boolean;
}

/** A labelled field, or with `inline` the box alone for a value inside a row or a sentence, named
 *  by `label` and as wide as `width` (px). */
export type ShTextFieldProps = TextFieldBase &
  (
    | {
        /** The box alone, without the field's label line. */
        inline?: false;
        /** The field's label, above the box; with `inline`, the box's accessible name. */
        label: ReactNode;
        /** A line under the label, read with the box. */
        description?: ReactNode;
      }
    | {
        inline: true;
        label: string;
        /** The box's width in px; its content's width by default. */
        width?: number;
      }
  );

// The props of the client's text input, which draws with the look its class gives it and hands
// its change event over.
export const inputProps = (p: {
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) => ({
  value: p.value,
  placeholder: p.placeholder,
  className: "sh-input__field",
  onChange: (e: ChangeEvent<HTMLInputElement>) => p.onChange(e.target.value),
});

// Only the library's box sits in a line, takes Enter, the focus at mount or a disabled state, and
// asks the keyboard for an address.
const lentProps = (p: ShTextFieldProps) =>
  (p.type ?? "text") === "text" &&
  setOnly(p, "id value onChange placeholder type label description")
    ? inputProps(p)
    : undefined;

/** A text input whose box is a focus stop; activating the box puts the caret in the input. The
 *  box is the client's text input when the host lends it and the field asks for none of the
 *  library's box's own. */
export function ShTextField(p: ShTextFieldProps) {
  const box = useLent("field", "controls.TextInput", lentProps(p), <TextBox {...p} />);
  if (p.inline) return box;
  return (
    <ShField label={p.label} description={p.description} htmlFor={p.id}>
      {box}
    </ShField>
  );
}

function TextBox(p: ShTextFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const submit = () => p.onSubmit?.(p.value);
  const stop = useTextFocus(
    input,
    { value: p.value, onText: p.onChange, onEnter: submit },
    p.disabled,
  );
  const focusRef = useShFocusAtMount(p.autoFocus);
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") submit();
  };
  const description = p.inline ? undefined : p.description;
  return (
    <ShFocusable
      className="sh-input"
      flow="horizontal"
      focusWithin
      style={p.inline && p.width ? { width: `${p.width}px` } : undefined}
      elementRef={p.autoFocus ? focusRef : undefined}
      disabled={p.disabled}
      {...stop}
    >
      <input
        ref={input}
        id={p.id}
        className="sh-input__field"
        type={p.type ?? "text"}
        value={p.value}
        placeholder={p.placeholder}
        disabled={p.disabled}
        aria-label={p.inline ? p.label : undefined}
        aria-describedby={description ? `${p.id}-desc` : undefined}
        onChange={(e: ChangeEvent<HTMLInputElement>) => p.onChange(e.target.value)}
        onKeyDown={onKeyDown}
      />
    </ShFocusable>
  );
}
