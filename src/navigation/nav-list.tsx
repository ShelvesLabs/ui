import type { ReactNode } from "react";
import { ShFocusable } from "../focus";

export interface ShNavItem<T extends string = string> {
  id: T;
  label: ReactNode;
  icon?: ReactNode;
  /** Short text at the end of the item (a count, "off"). */
  meta?: ReactNode;
}

export interface ShNavListProps<T extends string = string> {
  items: ReadonlyArray<ShNavItem<T>>;
  /** The item whose content shows beside the list. */
  selected?: T;
  onSelect: (id: T) => void;
  ariaLabel: string;
}

/**
 * A side column of places, drawn as the client's settings navigation: the selected item in white,
 * a little larger, over the accent fading out from the left; the others in gray.
 */
export function ShNavList<T extends string>(p: ShNavListProps<T>) {
  return (
    <ShFocusable
      className="sh-nav-list"
      role="tablist"
      aria-label={p.ariaLabel}
      aria-orientation="vertical"
      flow="vertical"
    >
      {p.items.map((item) => (
        <ShFocusable
          key={item.id}
          as="button"
          role="tab"
          className="sh-nav-item"
          aria-selected={item.id === p.selected}
          onActivate={() => p.onSelect(item.id)}
        >
          <span className="sh-nav-item__content">
            {item.icon ? <span className="sh-nav-item__icon">{item.icon}</span> : null}
            <span className="sh-nav-item__label">{item.label}</span>
          </span>
          {item.meta != null ? <span className="sh-nav-item__meta">{item.meta}</span> : null}
        </ShFocusable>
      ))}
    </ShFocusable>
  );
}
