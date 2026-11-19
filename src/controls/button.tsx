import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShCount } from "./chip";

export interface ShButtonProps {
  children?: ReactNode;
  icon?: ReactNode;
  variant?: "secondary" | "primary" | "danger" | "ghost";
  /** `square`: icon button (QAM header). `wide`: full-width modal button. */
  shape?: "default" | "square" | "wide";
  /** Counter shown inside the button (unread notifications). */
  count?: number;
  /** Required when the button shows only an icon. */
  ariaLabel?: string;
  disabled?: boolean;
  onActivate: () => void;
  onSecondary?: () => void;
}

export function ShButton(props: ShButtonProps) {
  const showCount = typeof props.count === "number" && props.count > 0;
  return (
    <ShFocusable
      as="button"
      className="sh-btn"
      data-sh-variant={props.variant ?? "secondary"}
      data-sh-shape={props.shape && props.shape !== "default" ? props.shape : undefined}
      aria-label={props.ariaLabel}
      title={props.ariaLabel}
      disabled={props.disabled}
      onActivate={props.onActivate}
      onSecondary={props.onSecondary}
    >
      {props.icon}
      {props.children}
      {showCount ? <ShCount value={props.count as number} tone="accent" /> : null}
    </ShFocusable>
  );
}
