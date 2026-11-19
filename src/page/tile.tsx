import type { CSSProperties, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { cx } from "../kernel";

export interface ShTileProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  /** Icon tile background (CSS color or gradient). */
  iconBg?: string;
  /** Art band background: a CSS gradient or `url(...)`; the icon sits on it. */
  art?: string;
  /** A tag (ShTag) next to the title. */
  tag?: ReactNode;
  /** Shown with a check before the title, and announced as pressed. */
  selected?: boolean;
  disabled?: boolean;
  onActivate?: () => void;
  className?: string;
}

function tileStyle(art?: string, iconBg?: string): CSSProperties | undefined {
  const style: Record<string, string> = {};
  if (art) style["--sh-art"] = art;
  if (iconBg) style["--sh-icon-bg"] = iconBg;
  return Object.keys(style).length > 0 ? (style as CSSProperties) : undefined;
}

/** A card for a grid of choices: art or an icon, a title with a tag, and a selected state that only
 *  activation changes. */
export function ShTile(p: ShTileProps) {
  const icon = p.icon ? <span className="sh-plugin-icon sh-tile__icon">{p.icon}</span> : null;
  return (
    <ShFocusable
      as="button"
      className={cx("sh-tile", p.className)}
      style={tileStyle(p.art, p.iconBg)}
      data-sh-selected={p.selected ? "true" : undefined}
      aria-pressed={p.selected}
      disabled={p.disabled}
      onActivate={p.onActivate}
      focusable
    >
      {p.art ? <span className="sh-tile__art">{icon}</span> : icon}
      <span className="sh-tile__body">
        <span className="sh-tile__head">
          {p.selected ? (
            <span className="sh-tile__check" aria-hidden="true">
              ✓
            </span>
          ) : null}
          <span className="sh-tile__title">{p.title}</span>
          {p.tag}
        </span>
        {p.description ? <span className="sh-tile__desc">{p.description}</span> : null}
      </span>
    </ShFocusable>
  );
}

export interface ShTileGridProps {
  children?: ReactNode;
  /** The narrowest a column gets, in px (180 by default); the grid fits as many as the width allows. */
  minWidth?: number;
  /** Accessible name; the grid is then a named group. */
  label?: string;
  className?: string;
}

/**
 * A grid of tiles (or capsules) whose column count follows its width. It is one focus group with
 * no flow of its own, so the client lays it out by its grid: left and right move along a line, up
 * and down between lines.
 */
export function ShTileGrid(p: ShTileGridProps) {
  const style = p.minWidth ? ({ "--sh-tile-min": `${p.minWidth}px` } as CSSProperties) : undefined;
  return (
    <ShFocusable
      className={cx("sh-tile-grid", p.className)}
      style={style}
      role={p.label ? "group" : undefined}
      aria-label={p.label}
    >
      {p.children}
    </ShFocusable>
  );
}
