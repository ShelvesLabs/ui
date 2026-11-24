import { createElement, useRef } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { ShButton, ShSliderRow, ShToggleRow, useTextFocus } from "../controls";
import { ShSection } from "../feedback";
import { ShFocusable } from "../focus";
import { callerContent, useMember, useSh } from "../provider";
import { memberOf, useClientMember } from "./member";

export interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** A labeled on/off row: the client's own when the host lends it, else the library's. */
export function ToggleRow(p: ToggleRowProps) {
  return useClientMember(
    "controls.ToggleRow",
    {
      label: p.label,
      description: p.description,
      checked: p.checked,
      disabled: p.disabled,
      onChange: p.onChange,
    },
    <ShToggleRow {...p} />,
  );
}

export interface SliderRowProps {
  label: string;
  description?: string;
  /** Drawn before the track. */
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
  const step = p.step ?? 1;
  return useClientMember(
    "controls.SliderRow",
    {
      label: p.label,
      description: p.description,
      icon: p.icon && callerContent(p.icon),
      value: p.value,
      min: p.min,
      max: p.max,
      step,
      disabled: p.disabled,
      onChange: p.onChange,
    },
    <ShSliderRow {...p} step={step} />,
  );
}

export interface ActionButtonProps {
  onActivate: () => void;
  disabled?: boolean;
  children?: ReactNode;
}

/** A button that runs an action: the client's own when the host lends it, else the library's. */
export function ActionButton(p: ActionButtonProps) {
  return useClientMember(
    "controls.ActionButton",
    { onClick: () => p.onActivate(), disabled: p.disabled, children: callerContent(p.children) },
    <ShButton {...p} />,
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
  const { ui } = useSh();
  const field = memberOf(ui, "controls.TextInput");
  return useMember(
    ui,
    "controls.TextInput",
    // The client's field takes its look from the class it is given: the library's box and field.
    field && (
      <div className="sh-input">
        {createElement(field, {
          value: p.value,
          placeholder: p.placeholder,
          className: "sh-input__field",
          onChange: (e: ChangeEvent<HTMLInputElement>) => p.onChange(e.target.value),
        })}
      </div>
    ),
    () => <InputBox {...p} />,
  );
}

export interface ControlGroupProps {
  title?: string;
  children?: ReactNode;
}

/** A titled group of rows: the client's own when the host lends it, else the library's section. */
export function ControlGroup(p: ControlGroupProps) {
  return useClientMember(
    "page.ControlGroup",
    { title: p.title, children: callerContent(p.children) },
    <ShSection title={p.title}>{p.children}</ShSection>,
  );
}
