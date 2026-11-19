import { useRef } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { ShButton, ShSliderRow, ShToggleRow, useTextFocus } from "../controls";
import { ShSection } from "../feedback";
import { ShFocusable } from "../focus";
import { ClientMember } from "./member";

export interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** A labeled on/off row: the client's own when the host lends it, else the library's. */
export function ToggleRow(p: ToggleRowProps) {
  return (
    <ClientMember
      path="controls.ToggleRow"
      props={{
        label: p.label,
        description: p.description,
        checked: p.checked,
        disabled: p.disabled,
        onChange: p.onChange,
      }}
      fallback={<ShToggleRow {...p} />}
    />
  );
}

export interface SliderRowProps {
  label: string;
  description?: string;
  /** Drawn by the client's row; the library's has none. */
  icon?: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

/** A labeled row with a slider over a range: the client's own when the host lends it, else the
 *  library's. */
export function SliderRow(p: SliderRowProps) {
  const { icon, ...row } = p;
  const step = p.step ?? 1;
  return (
    <ClientMember
      path="controls.SliderRow"
      props={{
        label: p.label,
        description: p.description,
        icon,
        value: p.value,
        min: p.min,
        max: p.max,
        step,
        disabled: p.disabled,
        onChange: p.onChange,
      }}
      fallback={<ShSliderRow {...row} step={step} />}
    />
  );
}

export interface ActionButtonProps {
  onActivate: () => void;
  disabled?: boolean;
  children?: ReactNode;
}

/** A button that runs an action: the client's own when the host lends it, else the library's. */
export function ActionButton(p: ActionButtonProps) {
  return (
    <ClientMember
      path="controls.ActionButton"
      props={{ onClick: () => p.onActivate(), disabled: p.disabled, children: p.children }}
      fallback={<ShButton {...p} />}
    />
  );
}

export interface TextInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

// The library's input box: a focus stop whose activation puts the caret in the input.
function InputBox(p: TextInputProps) {
  const input = useRef<HTMLInputElement>(null);
  const stop = useTextFocus(input);
  return (
    <ShFocusable className="sh-input" flow="horizontal" focusWithin {...stop}>
      <input
        ref={input}
        className="sh-input__field"
        type="text"
        value={p.value}
        placeholder={p.placeholder}
        onChange={(e: ChangeEvent<HTMLInputElement>) => p.onChange(e.target.value)}
      />
    </ShFocusable>
  );
}

/** A one-line text field: the client's own when the host lends it, else the library's. */
export function TextInput(p: TextInputProps) {
  return (
    <ClientMember
      path="controls.TextInput"
      // The client's field takes its look from the class it is given: the library's box and field.
      frame="sh-input"
      props={{
        value: p.value,
        placeholder: p.placeholder,
        className: "sh-input__field",
        onChange: (e: ChangeEvent<HTMLInputElement>) => p.onChange(e.target.value),
      }}
      fallback={<InputBox {...p} />}
    />
  );
}

export interface ControlGroupProps {
  title?: string;
  children?: ReactNode;
}

/** A titled group of rows: the client's own when the host lends it, else the library's section. */
export function ControlGroup(p: ControlGroupProps) {
  return (
    <ClientMember
      path="page.ControlGroup"
      props={{ title: p.title, children: p.children }}
      fallback={<ShSection title={p.title}>{p.children}</ShSection>}
    />
  );
}
