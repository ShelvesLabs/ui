/** Props of {@link ShHairline}. */
export interface ShHairlineProps {
  /** `thin` (1 px) by default, or `thick` (1.5 px). */
  weight?: "thin" | "thick";
  /** Inset from both ends by the side inset, as a row's line is. */
  inset?: boolean;
  /** Draws the line upright, between side-by-side pieces. */
  vertical?: boolean;
}

/** A line that separates, announced as a separator. */
export function ShHairline(p: ShHairlineProps) {
  return (
    <div
      className="sh-hairline"
      role="separator"
      aria-orientation={p.vertical ? "vertical" : "horizontal"}
      data-sh-weight={p.weight === "thick" ? "thick" : undefined}
      data-sh-inset={p.inset ? "true" : undefined}
    />
  );
}
