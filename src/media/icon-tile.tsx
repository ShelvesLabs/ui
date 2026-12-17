import type { CSSProperties, ReactNode } from "react";

/** Props of {@link ShIconTile}. */
export interface ShIconTileProps {
  /** The icon drawn on the tile. */
  icon: ReactNode;
  /** A color or a gradient; the surface's lighter gray by default. */
  background?: string;
  /** `sm` (30 px, 24 compact) by default, `md` 36, `lg` 72 for a header. */
  size?: "sm" | "md" | "lg";
  /** Names the tile as an image; without it the text beside the tile names it. */
  label?: string;
  /** Added to the tile. */
  className?: string;
}

/** An icon on a square of its own, as a list, a card or a header shows an item's icon. */
export function ShIconTile(p: ShIconTileProps) {
  const style = p.background ? ({ "--sh-icon-bg": p.background } as CSSProperties) : undefined;
  return (
    <span
      className={p.className ? `sh-icon-tile ${p.className}` : "sh-icon-tile"}
      data-sh-size={p.size && p.size !== "sm" ? p.size : undefined}
      style={style}
      role={p.label ? "img" : undefined}
      aria-label={p.label}
      aria-hidden={p.label ? undefined : true}
    >
      {p.icon}
    </span>
  );
}
