import type { ReactNode, RefObject } from "react";
import { hasFocusTarget } from "../focus";
import { useSh } from "../provider";

export interface ShFieldProps {
  label: ReactNode;
  description?: ReactNode;
  /** The control (input, dropdown, segmented). */
  children: ReactNode;
  /** Id of the input; the description gets `<id>-desc` for aria-describedby. */
  htmlFor?: string;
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
    onActivate: disabled ? undefined : () => input.current?.focus(),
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
