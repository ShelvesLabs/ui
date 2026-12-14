import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShKeyCombo } from "../media";
import type { ShComboKey } from "../media";
import { ShButton } from "./button";

/** One button of a {@link ShComboRow}. */
export interface ShComboAction {
  /** Identifies the action; unique among the row's. */
  id: string;
  /** The button's text, or its accessible name when it shows an icon. */
  label: string;
  /** Draws the action as a square icon button. */
  icon?: ReactNode;
  /** Runs when the button is pressed. */
  onActivate: () => void;
  /** Still a focus stop, drawn faded, and runs nothing. */
  disabled?: boolean;
}

/** Props of {@link ShComboRow}. */
export interface ShComboRowProps {
  /** The row's title. */
  label: ReactNode;
  /** A line under the title. */
  description?: ReactNode;
  /** The current combination, in the order its parts are pressed. */
  combo: ReadonlyArray<ShComboKey>;
  /** The name of the combination as a whole ("Steam and A"). */
  comboLabel?: string;
  /** Shown when there is no combination. */
  unsetLabel: ReactNode;
  /** Capture, clear, back to the default: each its own focus stop. */
  actions: ReadonlyArray<ShComboAction>;
}

/** A row with a combination of buttons or keys and the caller's actions on it. */
export function ShComboRow(p: ShComboRowProps) {
  return (
    <ShFocusable className="sh-row sh-combo-row" flow="horizontal" focusWithin>
      <span className="sh-row__text">
        <span className="sh-row__label">{p.label}</span>
        {p.description ? <span className="sh-row__desc">{p.description}</span> : null}
      </span>
      <span className="sh-combo-row__combo">
        {p.combo.length > 0 ? <ShKeyCombo keys={p.combo} label={p.comboLabel} /> : p.unsetLabel}
      </span>
      <span className="sh-row__after">
        {p.actions.map((a) =>
          a.icon ? (
            <ShButton
              key={a.id}
              shape="square"
              icon={a.icon}
              ariaLabel={a.label}
              disabled={a.disabled}
              onActivate={a.onActivate}
            />
          ) : (
            <ShButton key={a.id} disabled={a.disabled} onActivate={a.onActivate}>
              {a.label}
            </ShButton>
          ),
        )}
      </span>
    </ShFocusable>
  );
}
