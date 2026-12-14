import type { CSSProperties, ReactNode } from "react";
import { ShFocusable } from "../focus";

/** Props of {@link ShGroupTile}. */
export interface ShGroupTileProps {
  /** The group's name. */
  name: ReactNode;
  /** How many items the group holds, as the caller writes it. */
  count?: ReactNode;
  /** The tile's color (a CSS color); the client's collection color by default. */
  color?: string;
  /** Up to four images of the group's items, by address. */
  previews?: ReadonlyArray<string>;
  /** Called when the tile is activated. */
  onActivate?: () => void;
}

/** A square stop standing for a set of items, as the client's collections are: its color, the
 *  name, a count and a preview of the first items, which rises with focus. */
export function ShGroupTile(p: ShGroupTileProps) {
  const style = p.color ? ({ "--sh-group-color": p.color } as CSSProperties) : undefined;
  const previews = p.previews?.slice(0, 4) ?? [];
  return (
    <ShFocusable
      as="button"
      className="sh-group-tile"
      style={style}
      focusable
      onActivate={p.onActivate}
    >
      {previews.length > 0 ? (
        <span className="sh-group-tile__preview" aria-hidden="true">
          {previews.map((src, at) => (
            // The same image may stand for two items; the place tells them apart.
            <img key={at} className="sh-group-tile__art" src={src} alt="" />
          ))}
        </span>
      ) : null}
      <span className="sh-group-tile__name">{p.name}</span>
      {p.count != null ? <span className="sh-group-tile__count">{p.count}</span> : null}
    </ShFocusable>
  );
}
