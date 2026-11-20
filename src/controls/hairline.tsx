import type { ReactNode } from "react";
import { ShFocusable } from "../focus";

export interface ShHairlineProps {
  /** `thin` (1 px) by default, or `thick` (1.5 px). */
  weight?: "thin" | "thick";
  /** Inset from both ends by the side inset, as a row's line is. */
  inset?: boolean;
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

export interface ShButtonSetProps {
  /** `end` by default, as a dialog's footer or an Add under a list. */
  align?: "start" | "center" | "end";
  /** `wide` puts the gap between blocks between the buttons. */
  gap?: "normal" | "wide";
  /** The buttons share the whole width, as a dialog's pair does. */
  fill?: boolean;
  children?: ReactNode;
}

/** Buttons side by side, one horizontal focus group, each at least the action width. */
export function ShButtonSet(p: ShButtonSetProps) {
  return (
    <ShFocusable
      className="sh-btn-set"
      flow="horizontal"
      data-sh-align={p.align && p.align !== "end" ? p.align : undefined}
      data-sh-gap={p.gap === "wide" ? "wide" : undefined}
      data-sh-fill={p.fill ? "true" : undefined}
    >
      {p.children}
    </ShFocusable>
  );
}
