import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShArtBox } from "./art-box";

/** Props of {@link ShMediaCard}. */
export interface ShMediaCardProps {
  /** The art's address; without it, or when it fails, the title is drawn over the box. */
  art?: string;
  /** Names the card; drawn over the art without an image, unless a fill takes its place there. */
  title: ReactNode;
  /** A color or a gradient for the art where there is no image. */
  fill?: string;
  /** `cover` (2:3) by default, `square`, `wide` (16:9) or `featured`: 16:9 at a shelf's height, two
   *  columns in a tile grid, a wide card elsewhere. */
  size?: "cover" | "square" | "wide" | "featured";
  /** The title under the art; by default only for `wide` and `featured`. */
  titleBelow?: boolean;
  /** One line under the art (a date, a play time). */
  caption?: ReactNode;
  /** A body under the art, for a card in a gallery. */
  description?: ReactNode;
  /** Tags in the card's body; with a description they make a card for a gallery. */
  tags?: ReactNode;
  /** An icon tile over the art's bottom start corner. */
  icon?: ReactNode;
  /** Badges over the art's top end corner. */
  badges?: ReactNode;
  /** Width in px outside a shelf; the width of its place otherwise. */
  width?: number;
  /** Accessible name when the title is not plain text. */
  label?: string;
  /** A, click, Enter or Space on the card. */
  onActivate?: () => void;
  /** X on the card. */
  onSecondary?: () => void;
  /** Y on the card. */
  onOptions?: () => void;
  /** Footer hint for X. */
  secondaryLabel?: string;
  /** Footer hint for Y. */
  optionsLabel?: string;
}

const RATIO = {
  cover: "portrait",
  square: "square",
  wide: "landscape",
  featured: "landscape",
} as const;

/** Art with its text as one focus stop: a cover, a square, a wide card or a featured one. */
export function ShMediaCard(p: ShMediaCardProps) {
  const size = p.size ?? "cover";
  const below = p.titleBelow ?? (size === "wide" || size === "featured");
  const body = p.description != null || p.tags != null;
  return (
    <ShFocusable
      as="button"
      className="sh-media-card"
      data-sh-size={size}
      style={p.width ? { width: `${p.width}px` } : undefined}
      aria-label={p.label ?? (typeof p.title === "string" ? p.title : undefined)}
      focusable
      onActivate={p.onActivate}
      onSecondary={p.onSecondary}
      onOptions={p.onOptions}
      secondaryLabel={p.secondaryLabel}
      optionsLabel={p.optionsLabel}
    >
      <span className="sh-media-card__art">
        <ShArtBox
          ratio={RATIO[size]}
          src={p.art}
          fill={p.fill}
          title={p.fill && below ? undefined : p.title}
          badges={p.badges}
        />
        {p.icon ? <span className="sh-media-card__icon">{p.icon}</span> : null}
      </span>
      {below || p.caption != null || body ? (
        <span className={body ? "sh-media-card__text sh-media-card__body" : "sh-media-card__text"}>
          {below ? <span className="sh-media-card__title">{p.title}</span> : null}
          {p.caption != null ? <span className="sh-media-card__caption">{p.caption}</span> : null}
          {p.description != null ? (
            <span className="sh-media-card__desc">{p.description}</span>
          ) : null}
          {p.tags != null ? <span className="sh-media-card__tags">{p.tags}</span> : null}
        </span>
      ) : null}
    </ShFocusable>
  );
}
