import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { cx } from "../kernel";

export interface ShItemCardProps {
  title: ReactNode;
  /** Colored type tag next to the title (ShTag). */
  tag?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  /** Short text before the actions (count, "cached 2 h ago"). */
  meta?: ReactNode;
  /** ShCircleButtons; each is its own focus target. */
  actions?: ReactNode;
  onActivate?: () => void;
  onSecondary?: () => void;
  onOptions?: () => void;
  secondaryLabel?: string;
  optionsLabel?: string;
  selected?: boolean;
  dim?: boolean;
  className?: string;
}

/** List card with a colored tag and circle actions (a plugin's item list, installed plugins). */
export function ShItemCard(p: ShItemCardProps) {
  return (
    <ShFocusable
      className={cx("sh-item-card", p.className)}
      data-sh-selected={p.selected ? "true" : undefined}
      data-sh-dim={p.dim ? "true" : undefined}
      flow="horizontal"
      focusWithin
    >
      <ShFocusable
        className="sh-item-card__main"
        onActivate={p.onActivate}
        onSecondary={p.onSecondary}
        onOptions={p.onOptions}
        secondaryLabel={p.secondaryLabel}
        optionsLabel={p.optionsLabel}
        focusable
      >
        {p.icon}
        <span className="sh-item-card__text">
          <span className="sh-item-card__title">
            {p.selected ? (
              <span className="sh-item-card__check" aria-hidden="true">
                ✓
              </span>
            ) : null}
            <span>{p.title}</span>
            {p.tag}
          </span>
          {p.subtitle ? <span className="sh-item-card__sub">{p.subtitle}</span> : null}
        </span>
      </ShFocusable>
      {p.meta != null ? <span className="sh-item-card__meta">{p.meta}</span> : null}
      {p.actions ? (
        <ShFocusable className="sh-item-card__actions" flow="horizontal">
          {p.actions}
        </ShFocusable>
      ) : null}
    </ShFocusable>
  );
}
