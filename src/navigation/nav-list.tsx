import { Fragment } from "react";
import type { ReactNode } from "react";
import { ShHairline } from "../controls";
import { ShFocusable } from "../focus";

export interface ShNavItem<T extends string = string> {
  id: T;
  label: ReactNode;
  icon?: ReactNode;
  /** Short text at the end of the item (a count, "off"). */
  meta?: ReactNode;
  /** Items of another group than the one before them start after a line. */
  group?: string;
  /** Still a focus stop, drawn darker, and reports nothing. */
  disabled?: boolean;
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
      {p.items.map((item, at) => (
        <Fragment key={item.id}>
          {at > 0 && item.group !== p.items[at - 1].group ? (
            <span className="sh-nav-list__line" aria-hidden="true">
              <ShHairline />
            </span>
          ) : null}
          <ShFocusable
            as="button"
            role="tab"
            className="sh-nav-item"
            aria-selected={item.id === p.selected}
            disabled={item.disabled}
            onActivate={() => p.onSelect(item.id)}
          >
            <span className="sh-nav-item__content">
              {item.icon ? <span className="sh-nav-item__icon">{item.icon}</span> : null}
              <span className="sh-nav-item__label">{item.label}</span>
            </span>
            {item.meta != null ? <span className="sh-nav-item__meta">{item.meta}</span> : null}
          </ShFocusable>
        </Fragment>
      ))}
    </ShFocusable>
  );
}
