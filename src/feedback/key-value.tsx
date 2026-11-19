import type { ReactNode } from "react";
import { ShFocusable } from "../focus";

export interface ShKeyValueItem {
  key: string;
  label: ReactNode;
  value: ReactNode;
  /** Monospaced value (default true, as in the Status tab). */
  mono?: boolean;
}

/** Read-only key/value pairs; each row is focusable so long lists scroll with the D-pad. */
export function ShKeyValue(p: { items: ReadonlyArray<ShKeyValueItem>; ariaLabel?: string }) {
  return (
    <dl className="sh-kv" aria-label={p.ariaLabel}>
      {p.items.map((item) => (
        <ShFocusable key={item.key} className="sh-kv__row sh-row" focusable>
          <dt className="sh-kv__key">{item.label}</dt>
          <dd className={item.mono === false ? "sh-kv__value" : "sh-kv__value sh-mono"}>
            {item.value}
          </dd>
        </ShFocusable>
      ))}
    </dl>
  );
}
