import { Fragment } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ShHairline } from "../controls";
import { ShFocusable } from "../focus";
import { cx } from "../kernel";

/** Props of {@link ShTile}. */
export interface ShTileProps {
  /** The choice's name. */
  title: ReactNode;
  /** A line under the title. */
  description?: ReactNode;
  /** Drawn on the art band, or alone when there is no art. */
  icon?: ReactNode;
  /** Icon tile background (CSS color or gradient). */
  iconBg?: string;
  /** Art band background: a CSS gradient or `url(...)`; the icon sits on it. */
  art?: string;
  /** A tag (ShTag) next to the title. */
  tag?: ReactNode;
  /** Shown with a check before the title, and announced as pressed. */
  selected?: boolean;
  /** `row`: the title and description first and the art as a thumbnail at the end, across the
   *  width of its place, as the client's card selector draws a choice. */
  layout?: "card" | "row";
  /** The tile stays a stop but cannot be activated. */
  disabled?: boolean;
  /** Called when the tile is activated. */
  onActivate?: () => void;
  /** Extra class on the tile. */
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
  const icon = p.icon ? <span className="sh-icon-tile sh-tile__icon">{p.icon}</span> : null;
  return (
    <ShFocusable
      as="button"
      className={cx("sh-tile", p.className)}
      style={tileStyle(p.art, p.iconBg)}
      data-sh-selected={p.selected ? "true" : undefined}
      data-sh-layout={p.layout === "row" ? "row" : undefined}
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

/** A group of a tile grid, under a header with its title and a line. */
export interface ShTileGroup {
  /** Unique key of the group. */
  id: string;
  /** The group's header text. */
  title: ReactNode;
  /** The group's tiles. */
  children?: ReactNode;
}

/** Props of {@link ShTileGrid}. */
export interface ShTileGridProps {
  /** Tiles drawn before the groups. */
  children?: ReactNode;
  /** Groups after the children, each under a header that sticks to the top while it scrolls. */
  groups?: ReadonlyArray<ShTileGroup>;
  /** The narrowest a column gets, in px (180 by default); the grid fits as many as the width
   *  allows.
   *  @default 180 */
  minWidth?: number;
  /** Tiles that do not fill a line share its width instead of leaving columns empty. */
  fill?: boolean;
  /** Accessible name; the grid is then a named group. */
  label?: string;
  /** Extra class on the grid. */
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
      data-sh-tile-min={p.minWidth ? "custom" : undefined}
      data-sh-fill={p.fill || undefined}
      role={p.label ? "group" : undefined}
      aria-label={p.label}
    >
      {p.children}
      {p.groups?.map((group) => (
        <Fragment key={group.id}>
          <div className="sh-tile-grid__header">
            <span className="sh-tile-grid__title">{group.title}</span>
            <ShHairline />
          </div>
          {group.children}
        </Fragment>
      ))}
    </ShFocusable>
  );
}
