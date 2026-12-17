import type { CSSProperties, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShIconTile } from "../media";

function artStyle(art?: string, iconBg?: string): CSSProperties | undefined {
  const style: Record<string, string> = {};
  if (art) style["--sh-art"] = art;
  if (iconBg) style["--sh-icon-bg"] = iconBg;
  return Object.keys(style).length > 0 ? (style as CSSProperties) : undefined;
}

/** Props of {@link ShHero}. */
export interface ShHeroProps {
  /** The page's title. */
  title: ReactNode;
  /** The large icon in the tile; without it no tile is drawn. */
  icon?: ReactNode;
  /** Icon tile background (a CSS color or gradient). */
  iconBg?: string;
  /** A line of meta under the title (author, source, license). */
  meta?: ReactNode;
  /** Chips under the meta line. */
  tags?: ReactNode;
  /** Art behind the band (a CSS image such as `url(...)` or a gradient). */
  art?: string;
  /** The caller's group of actions at the end, one D-pad row. */
  aside?: ReactNode;
}

/** A detail page's band: art behind, a large icon tile, the title, meta and tags, and the
 *  caller's actions. */
export function ShHero(p: ShHeroProps) {
  return (
    <section className="sh-hero" style={artStyle(p.art, p.iconBg)}>
      {p.icon ? <ShIconTile icon={p.icon} size="lg" /> : null}
      <div className="sh-hero__text">
        <h2 className="sh-hero__title">{p.title}</h2>
        {p.meta ? <span className="sh-hero__meta">{p.meta}</span> : null}
        {p.tags ? <span className="sh-chips">{p.tags}</span> : null}
      </div>
      {p.aside ? (
        <ShFocusable className="sh-hero__aside" flow="horizontal">
          {p.aside}
        </ShFocusable>
      ) : null}
    </section>
  );
}

/** Props of {@link ShIdentity}. */
export interface ShIdentityProps {
  /** The icon in the tile; without it no tile is drawn. */
  icon?: ReactNode;
  /** Icon tile background (CSS color or gradient). */
  iconBg?: string;
  /** The item's name. */
  title: ReactNode;
  /** A line under the name ("1.2.0 · Example Studio"). */
  meta?: ReactNode;
  /** Badges under the title. */
  tags?: ReactNode;
}

/** The identity of an item: its tile, its name, a line of meta and its tags. */
export function ShIdentity(p: ShIdentityProps) {
  return (
    <div className="sh-identity">
      <div className="sh-identity__top">
        {p.icon ? (
          <ShIconTile icon={p.icon} background={p.iconBg} className="sh-identity__icon" />
        ) : null}
        <div className="sh-identity__text">
          <span className="sh-identity__title">{p.title}</span>
          {p.meta ? <span className="sh-identity__meta">{p.meta}</span> : null}
        </div>
      </div>
      {p.tags ? <div className="sh-chips">{p.tags}</div> : null}
    </div>
  );
}
