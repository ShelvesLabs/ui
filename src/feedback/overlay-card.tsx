import type { ReactNode } from "react";

/** An inert card for an overlay beside the QAM: never focusable, and the pointer passes through. */
export function ShOverlayCard(p: {
  /** A small heading at the top of the card. */
  title?: ReactNode;
  /** What the card shows. */
  children?: ReactNode;
  /** A class added to the card's own, for its place on screen. */
  className?: string;
}) {
  return (
    <div className={p.className ? `sh-overlay-card ${p.className}` : "sh-overlay-card"} role="note">
      {p.title ? <span className="sh-overlay-card__title">{p.title}</span> : null}
      {p.children}
    </div>
  );
}
