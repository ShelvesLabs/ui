import type { ReactNode } from "react";
import { ShFocusable } from "../focus";

export interface ShCapability {
  /** Capability id as declared in the manifest (`ui.overlay`). */
  id: string;
  /** What it means for the user ("Overlay left of the QAM"). */
  label: ReactNode;
  note?: ReactNode;
}

/** What a plugin can do: user wording on the left, the declared id on the right. */
export function ShCapabilityList(p: {
  items: ReadonlyArray<ShCapability>;
  footer?: ReactNode;
  ariaLabel?: string;
}) {
  return (
    <div>
      <ul className="sh-caps" aria-label={p.ariaLabel}>
        {p.items.map((item) => (
          <ShFocusable as="li" key={item.id} className="sh-caps__row sh-row" focusable>
            <span>
              {item.label}
              {item.note ? <span className="sh-caps__note">{item.note}</span> : null}
            </span>
            <span className="sh-caps__id">{item.id}</span>
          </ShFocusable>
        ))}
      </ul>
      {p.footer ? <p className="sh-section__note">{p.footer}</p> : null}
    </div>
  );
}
