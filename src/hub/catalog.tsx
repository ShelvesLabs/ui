import type { CSSProperties, ReactNode } from "react";
import { ShFocusable } from "../focus";

function artStyle(art?: string, iconBg?: string): CSSProperties | undefined {
  const style: Record<string, string> = {};
  if (art) style["--sh-art"] = art;
  if (iconBg) style["--sh-icon-bg"] = iconBg;
  return Object.keys(style).length > 0 ? (style as CSSProperties) : undefined;
}

export interface ShCapsuleProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  /** Icon tile background (CSS color or gradient). */
  iconBg?: string;
  /** Art area background: a CSS gradient or `url(...)`. */
  art?: string;
  /** Badges and tags under the description. */
  tags?: ReactNode;
  /** Tag in the art's top-right corner (e.g. INSTALLED). */
  cornerTag?: ReactNode;
  onActivate?: () => void;
}

/** Catalog card: art with the icon, name, one-line description and tags. */
export function ShCapsule(p: ShCapsuleProps) {
  return (
    <ShFocusable
      as="button"
      className="sh-capsule"
      style={artStyle(p.art, p.iconBg)}
      onActivate={p.onActivate}
      focusable
    >
      <span className="sh-capsule__art">
        {p.icon ? <span className="sh-plugin-icon">{p.icon}</span> : null}
        {p.cornerTag ? <span className="sh-capsule__corner">{p.cornerTag}</span> : null}
      </span>
      <span className="sh-capsule__body">
        <span className="sh-capsule__title">{p.title}</span>
        {p.description ? <span className="sh-capsule__desc">{p.description}</span> : null}
        {p.tags ? <span className="sh-capsule__tags">{p.tags}</span> : null}
      </span>
    </ShFocusable>
  );
}

export interface ShHeroHeaderProps {
  title: ReactNode;
  icon?: ReactNode;
  iconBg?: string;
  /** Author · source · license line. */
  meta?: ReactNode;
  tags?: ReactNode;
  art?: string;
  /** Version box and main action (Install / Update / Open). */
  aside?: ReactNode;
}

/** Plugin detail hero band: icon, name, meta, tags and the version/action box. */
export function ShHeroHeader(p: ShHeroHeaderProps) {
  return (
    <section className="sh-hero" style={artStyle(p.art, p.iconBg)}>
      {p.icon ? <span className="sh-plugin-icon">{p.icon}</span> : null}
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
