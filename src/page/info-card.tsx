import type { ReactNode } from "react";

/** Props of {@link ShInfoCard}. */
export interface ShInfoCardProps {
  /** What the card is about, on its first line. */
  title: ReactNode;
  /** Drawn before the title. */
  icon?: ReactNode;
  /** The card's content, top to bottom: rows, tiles, figures, lines. */
  children?: ReactNode;
}

/** A framed card of facts under a small title, as a diagnostics page shows the system's. */
export function ShInfoCard(p: ShInfoCardProps) {
  return (
    <section className="sh-info-card">
      <h3 className="sh-info-card__title">
        {p.icon}
        {p.title}
      </h3>
      {p.children}
    </section>
  );
}
