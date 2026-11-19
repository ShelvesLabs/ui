import type { ReactNode } from "react";

/** An inert card for an overlay beside the QAM: never focusable, and the pointer passes through. */
export function ShOverlayCard(p: { title?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={p.className ? `sh-overlay-card ${p.className}` : "sh-overlay-card"} role="note">
      {p.title ? <span className="sh-overlay-card__title">{p.title}</span> : null}
      {p.children}
    </div>
  );
}
