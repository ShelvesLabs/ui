import type { ReactNode } from "react";

/** Props of {@link ShFigure}. */
export interface ShFigureProps {
  /** The number as the caller writes it, in the locale's form. */
  value: ReactNode;
  /** What it counts ("games launched"). */
  label: ReactNode;
  /** A line under it, such as the period it covers. */
  detail?: ReactNode;
  /** `hero` for the one figure a slide is about. */
  size?: "hero" | "large";
}

/** A figure read at a glance, its number over its label as text; never a stop of its own. */
export function ShFigure(p: ShFigureProps) {
  return (
    <p className="sh-figure" data-sh-size={p.size ?? "large"}>
      <span className="sh-figure__value">{p.value}</span>
      <span className="sh-figure__label">{p.label}</span>
      {p.detail ? <span className="sh-figure__detail">{p.detail}</span> : null}
    </p>
  );
}
