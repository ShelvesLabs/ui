import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { cx } from "../kernel";

/** Props of {@link ShItemCard}. */
export interface ShItemCardProps {
  /** The item's name. */
  title: ReactNode;
  /** Colored type tag next to the title (ShTag). */
  tag?: ReactNode;
  /** A line under the title. */
  subtitle?: ReactNode;
  /** Drawn at the start of the card. */
  icon?: ReactNode;
  /** Short text before the actions (count, "cached 2 h ago"). */
  meta?: ReactNode;
  /** ShCircleButtons; each is its own focus target. */
  actions?: ReactNode;
  /** Called when A is pressed on the card. */
  onActivate?: () => void;
  /** Called when the secondary button (X) is pressed on the card. */
  onSecondary?: () => void;
  /** Called when the options button (≡) is pressed on the card. */
  onOptions?: () => void;
  /** Footer text of the secondary button. */
  secondaryLabel?: string;
  /** Footer text of the options button. */
  optionsLabel?: string;
  /** Draws a check before the title. */
  selected?: boolean;
  /** Draws the card faded, as for something off. */
  dim?: boolean;
  /** Extra class on the card. */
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
