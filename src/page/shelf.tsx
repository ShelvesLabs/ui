import { useRef } from "react";
import type { CSSProperties, FocusEvent, ReactNode } from "react";
import { ShFocusable } from "../focus";

/** Props of {@link ShShelf}. */
export interface ShShelfProps {
  /** The items, each at the size the caller gives (art boxes, tiles, group tiles). */
  children?: ReactNode;
  /** Accessible name of the row. */
  label?: string;
  /** Gets the place of the item that takes focus, from the row's own focus events. */
  onItemFocus?: (index: number) => void;
  /** The height of its items in px; media cards take their width from it. */
  itemHeight?: number;
  /** Art drawn behind the row (a CSS image such as `url(...)`), usually the focused item's. */
  backdrop?: string;
}

/** A row that scrolls sideways, one horizontal focus group; the client scrolls the focused item
 *  into view, so the row schedules nothing. */
export function ShShelf(p: ShShelfProps) {
  const items = useRef<HTMLDivElement>(null);
  const { onItemFocus } = p;
  const onFocus = onItemFocus
    ? (e: FocusEvent) => {
        const index = Array.from(items.current?.children ?? []).findIndex((child) =>
          child.contains(e.target as Node),
        );
        if (index >= 0) onItemFocus(index);
      }
    : undefined;
  return (
    <ShFocusable
      className="sh-shelf"
      role={p.label ? "group" : undefined}
      aria-label={p.label}
      flow="horizontal"
      onFocus={onFocus}
      style={p.itemHeight ? ({ "--sh-shelf-h": `${p.itemHeight}px` } as CSSProperties) : undefined}
    >
      {p.backdrop ? (
        <span
          className="sh-shelf__backdrop"
          style={{ "--sh-art": p.backdrop } as CSSProperties}
          aria-hidden="true"
        />
      ) : null}
      <div className="sh-shelf__items" ref={items}>
        {p.children}
      </div>
    </ShFocusable>
  );
}
