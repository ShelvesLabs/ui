import type { ReactNode, RefObject } from "react";
import { focusElement, hasFocusTarget } from "../focus";
import type { ShDirection } from "../focus";
import type { HostUiPort } from "../host-port";
import { useSh } from "../provider";

/** Props of {@link ShField}. */
export interface ShFieldProps {
  /** The field's name, drawn above the control. */
  label: ReactNode;
  /** A line under the control, tied to it for assistive technology. */
  description?: ReactNode;
  /** The control (input, dropdown, segmented). */
  children: ReactNode;
  /** Id of the input; the description gets `<id>-desc` for aria-describedby. */
  htmlFor?: string;
}

// The caret goes into the input, and the client's keyboard comes up for it where the host has one:
// a controller has no other way to type.
function startTyping(ui: HostUiPort, input: HTMLElement | null) {
  if (!input) return;
  input.focus();
  ui.keyboard?.show?.(input);
}

/**
 * The focus-stop props of the box around a text input. The client's navigation reaches only its
 * focus targets, never a bare input, so the box is the stop and its activation focuses the input.
 * Without the host's focus target the input itself is the tab stop.
 */
export function useTextFocus(input: RefObject<HTMLElement | null>, disabled?: boolean) {
  const { ui } = useSh();
  return {
    role: "group",
    tabIndex: hasFocusTarget(ui) ? undefined : -1,
    onActivate: disabled ? undefined : () => startTyping(ui, input.current),
  };
}

/**
 * The direction handler of the stop around an input. The client moves on from its focus stop, not
 * from the input inside it: with the caret in the input, up or down would first bring the focus
 * back to the stop. Handing it back before the move lets one press reach what is above or below.
 */
export function useLeaveInput(
  input: RefObject<HTMLElement | null>,
  stop: RefObject<HTMLElement | null>,
) {
  const { ui } = useSh();
  return (dir: ShDirection) => {
    const el = input.current;
    if ((dir === "up" || dir === "down") && el && el.ownerDocument.activeElement === el) {
      focusElement(ui, stop.current);
    }
    return false;
  };
}

/** Labeled field for modals and forms (name, URL, search). */
export function ShField(props: ShFieldProps) {
  const descId = props.htmlFor ? `${props.htmlFor}-desc` : undefined;
  return (
    <div className="sh-field">
      <label className="sh-field__label" htmlFor={props.htmlFor}>
        {props.label}
      </label>
      {props.children}
      {props.description ? (
        <span className="sh-field__desc" id={descId}>
          {props.description}
        </span>
      ) : null}
    </div>
  );
}
