import { useRef } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { ShButton, ShSliderRow, ShToggleRow, useTextFocus } from "../controls";
import { inputProps } from "../controls/text-field";
import { ShSection } from "../feedback";
import { ShFocusable } from "../focus";
import { useLent } from "../provider";

// Each wrapper is the library's piece with the client's props only: the piece draws the client's
// member when the host lends it, and itself otherwise.

/** Props of {@link ToggleRow}. */
export interface ToggleRowProps {
  /** The row's name. */
  label: string;
  /** A line under the name. */
  description?: string;
  /** Whether the switch is on. */
  checked: boolean;
  /** Called with the new state when the row is activated. */
  onChange: (checked: boolean) => void;
  /** Draws the row disabled. */
  disabled?: boolean;
}

/** A labeled on/off row: the client's own when the host lends it, else the library's. */
export function ToggleRow(p: ToggleRowProps) {
  return <ShToggleRow {...p} />;
}

/** Props of {@link SliderRow}. */
export interface SliderRowProps {
  /** The row's name. */
  label: string;
  /** A line under the name. */
  description?: string;
  /** Drawn before the track. */
  icon?: ReactNode;
  /** The current value, between `min` and `max`. */
  value: number;
  /** The lowest value. */
  min: number;
  /** The highest value. */
  max: number;
  /** The distance between values; 1 by default. @default 1 */
  step?: number;
  /** Called with the new value. */
  onChange: (value: number) => void;
  /** Draws the row disabled. */
  disabled?: boolean;
}

/** A labeled row with a slider over a range: the client's own when the host lends it, else the
 *  library's. */
export function SliderRow(p: SliderRowProps) {
  return <ShSliderRow {...p} step={p.step ?? 1} />;
}

/** Props of {@link ActionButton}. */
export interface ActionButtonProps {
  /** Called when the button is activated. */
  onActivate: () => void;
  /** Draws the button disabled. */
  disabled?: boolean;
  /** The button's text. */
  children?: ReactNode;
}

/** A button that runs an action: the client's own when the host lends it, else the library's. */
export function ActionButton(p: ActionButtonProps) {
  return <ShButton {...p} />;
}

/** Props of {@link TextInput}. */
export interface TextInputProps {
  /** The current text. */
  value: string;
  /** Called with the new text on each edit. */
  onChange: (value: string) => void;
  /** Shown while the field is empty. */
  placeholder?: string;
}

// The library's input box: a focus stop whose activation puts the caret in the input.
function InputBox(p: TextInputProps) {
  const input = useRef<HTMLInputElement>(null);
  const stop = useTextFocus(input, { value: p.value, onText: p.onChange });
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
  return useLent("field", "controls.TextInput", inputProps(p), <InputBox {...p} />);
}

/** Props of {@link ControlGroup}. */
export interface ControlGroupProps {
  /** The group's title. */
  title?: string;
  /** The group's rows. */
  children?: ReactNode;
}

/** A titled group of rows: the client's own when the host lends it, else the library's section. */
export function ControlGroup(p: ControlGroupProps) {
  return <ShSection {...p} />;
}
