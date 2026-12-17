import type { ReactNode } from "react";
import { ShKeyValue } from "./key-value";

/** One declared capability of a package. */
export interface ShCapability {
  /** Capability id as declared in the manifest (`ui.overlay`). */
  id: string;
  /** What it means for the user ("Overlay left of the QAM"). */
  label: ReactNode;
  /** A line under the label. */
  note?: ReactNode;
}

/** What a package declares it can do: user wording on the left, the declared id on the right. */
export function ShCapabilityList(p: {
  /** The capabilities, in the order to list them. */
  items: ReadonlyArray<ShCapability>;
  /** A line under the list, such as where the capabilities are declared. */
  footer?: ReactNode;
  /** The list's name for assistive tech. */
  ariaLabel?: string;
}) {
  return (
    <ShKeyValue
      className="sh-caps"
      items={p.items.map((item) => ({
        key: item.id,
        label: item.label,
        note: item.note,
        value: item.id,
        mono: false,
      }))}
      footer={p.footer}
      ariaLabel={p.ariaLabel}
    />
  );
}
