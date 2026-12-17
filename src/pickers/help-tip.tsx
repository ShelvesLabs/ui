import { useId, useState } from "react";
import type { ReactNode } from "react";
import { ShFocusable } from "../focus";

/** Props of {@link ShHelpTip}. */
export interface ShHelpTipProps {
  /** Accessible name of the button ("About sync"). */
  label: string;
  /** The help, shown in the balloon. */
  children: ReactNode;
}

/** A round question-mark button for a row's trailing targets; it opens and closes a balloon of
 *  help under it, and B closes it. */
export function ShHelpTip(p: ShHelpTipProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="sh-help">
      <ShFocusable
        as="button"
        className="sh-circle-btn sh-help__button"
        data-sh-round="true"
        aria-label={p.label}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        title={p.label}
        onActivate={() => setOpen(!open)}
        onCancel={open ? () => setOpen(false) : undefined}
      >
        ?
      </ShFocusable>
      {open ? (
        <span className="sh-help__balloon" id={id} role="note">
          {p.children}
        </span>
      ) : null}
    </span>
  );
}
