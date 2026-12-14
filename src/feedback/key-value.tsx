import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { cx } from "../kernel";
import type { ShTagTone } from "../controls";

/** One pair of {@link ShKeyValue}. */
export interface ShKeyValueItem {
  /** Unique key of the row. */
  key: string;
  /** The name on the left. */
  label: ReactNode;
  /** The value on the right. */
  value: ReactNode;
  /** A line under the label. */
  note?: ReactNode;
  /** Monospaced value (default true, as in the Status tab). */
  mono?: boolean;
  /** Colors the value, as a reading over or under a limit; the value's text still says it. */
  tone?: ShTagTone;
}

/** Props of {@link ShKeyValue}. */
export interface ShKeyValueProps {
  /** The pairs in order. */
  items: ReadonlyArray<ShKeyValueItem>;
  /** A note under the list. */
  footer?: ReactNode;
  /** Accessible name of the list. */
  ariaLabel?: string;
  /** Extra class on the list. */
  className?: string;
}

/** Read-only key/value pairs; each row is focusable so long lists scroll with the D-pad. */
export function ShKeyValue(p: ShKeyValueProps) {
  const list = (
    <dl className={cx("sh-kv", p.className)} aria-label={p.ariaLabel}>
      {p.items.map((item) => (
        <ShFocusable key={item.key} className="sh-kv__row sh-row" focusable>
          <dt className="sh-kv__key">
            {item.label}
            {item.note ? <span className="sh-kv__note">{item.note}</span> : null}
          </dt>
          <dd
            className={item.mono === false ? "sh-kv__value" : "sh-kv__value sh-mono"}
            data-sh-tone={item.tone}
          >
            {item.value}
          </dd>
        </ShFocusable>
      ))}
    </dl>
  );
  if (!p.footer) return list;
  return (
    <div>
      {list}
      <p className="sh-section__note">{p.footer}</p>
    </div>
  );
}
