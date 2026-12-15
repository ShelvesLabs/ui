import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShArtBox } from "../media";

/** Props of {@link ShResultRow}. */
export interface ShResultRowProps {
  /** The result's name, on one line. */
  title: ReactNode;
  /** The art's image address; the title shows over the art without it. */
  image?: string;
  /** Drawn before the title. */
  icon?: ReactNode;
  /** One line under the title. */
  detail?: ReactNode;
  /** Short text at the end. */
  meta?: ReactNode;
  /** The art's shape: `landscape` by default, `portrait` or `square`. @default "landscape" */
  artRatio?: "landscape" | "portrait" | "square";
  /** A, click, Enter or Space on the row. */
  onActivate?: () => void;
}

/** One focus stop for a search result or an item picked from a list: the art, the title
 *  on one line, a line of detail and the meta at the end. */
export function ShResultRow(p: ShResultRowProps) {
  return (
    <ShFocusable className="sh-row sh-result-row" focusable onActivate={p.onActivate}>
      <span className="sh-result-row__art" aria-hidden="true">
        <ShArtBox ratio={p.artRatio ?? "landscape"} src={p.image} title={p.title} />
      </span>
      <span className="sh-row__text">
        <span className="sh-row__label">
          {p.icon ? <span className="sh-result-row__icon">{p.icon}</span> : null}
          {p.title}
        </span>
        {p.detail ? <span className="sh-row__desc sh-truncate">{p.detail}</span> : null}
      </span>
      {p.meta != null ? <span className="sh-row__meta">{p.meta}</span> : null}
    </ShFocusable>
  );
}
