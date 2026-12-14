import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ShFocusable } from "../focus";

/** Props of {@link ShArtBox}. */
export interface ShArtBoxProps {
  /** The image's address; without it, or when it fails, the title shows instead. */
  src?: string;
  /** What the art shows, drawn over the box when there is no image. */
  title?: ReactNode;
  /** A color or a gradient the box shows in place of the page color, behind or without an image. */
  fill?: string;
  /** The image's alternative text; empty by default, as the title or the label names the art. */
  alt?: string;
  /** `portrait` (2:3) by default, `square` or `landscape` (16:9). */
  ratio?: "portrait" | "square" | "landscape";
  /** Width in px; the width of its place otherwise. */
  width?: number;
  /** A line under the art, such as a date or a play time. */
  caption?: ReactNode;
  /** Badges in the art's top corner. */
  badges?: ReactNode;
  /** Makes the art a focus stop. */
  onActivate?: () => void;
  /** Accessible name of the art when it is a focus stop. */
  label?: string;
}

type Loading = { src?: string; status: "loaded" | "failed" };

/** Art at a ratio: the page color while it loads, the title over it without an image, the image
 *  fading in once loaded. */
export function ShArtBox(p: ShArtBoxProps) {
  const [loading, setLoading] = useState<Loading | null>(null);
  const status = loading?.src === p.src ? loading?.status : undefined;
  const shown = Boolean(p.src) && status !== "failed";
  const fill = p.fill ? ({ "--sh-art-fill": p.fill } as CSSProperties) : undefined;
  const frame = (
    <span className="sh-art-box__frame" style={fill}>
      {shown ? (
        <img
          className="sh-art-box__img"
          src={p.src}
          alt={p.alt ?? ""}
          data-sh-loaded={status === "loaded" ? "true" : undefined}
          onLoad={() => setLoading({ src: p.src, status: "loaded" })}
          onError={() => setLoading({ src: p.src, status: "failed" })}
        />
      ) : null}
      {!shown && p.title ? <span className="sh-art-box__title">{p.title}</span> : null}
      {p.badges ? <span className="sh-art-box__badges">{p.badges}</span> : null}
    </span>
  );
  const caption = p.caption ? <span className="sh-art-box__caption">{p.caption}</span> : null;
  const attrs = {
    className: "sh-art-box",
    "data-sh-ratio": p.ratio ?? "portrait",
    style: p.width ? { width: `${p.width}px` } : undefined,
  };
  if (!p.onActivate) {
    return (
      <div {...attrs}>
        {frame}
        {caption}
      </div>
    );
  }
  return (
    <ShFocusable as="button" {...attrs} aria-label={p.label} onActivate={p.onActivate}>
      {frame}
      {caption}
    </ShFocusable>
  );
}
