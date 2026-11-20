import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShCount } from "./chip";

export interface ShButtonProps {
  children?: ReactNode;
  icon?: ReactNode;
  /** `primary` and `danger` show their color when focused. */
  variant?: "secondary" | "primary" | "danger" | "ghost";
  /** `square`: icon button (QAM header). `wide`: full-width modal button. */
  shape?: "default" | "square" | "wide";
  /** Counter shown inside the button (unread notifications). */
  count?: number;
  /** Required when the button shows only an icon. */
  ariaLabel?: string;
  /** Still a focus stop, drawn faded, and runs nothing. */
  disabled?: boolean;
  /** While set, a loading ring and this text replace the content and the button runs nothing. */
  busy?: string;
  onActivate: () => void;
  onSecondary?: () => void;
}

export function ShButton(props: ShButtonProps) {
  const showCount = typeof props.count === "number" && props.count > 0;
  const busy = Boolean(props.busy);
  return (
    <ShFocusable
      as="button"
      className="sh-btn"
      data-sh-variant={props.variant ?? "secondary"}
      data-sh-shape={props.shape && props.shape !== "default" ? props.shape : undefined}
      aria-label={props.ariaLabel}
      aria-busy={busy || undefined}
      title={props.ariaLabel}
      disabled={props.disabled}
      focusable
      onActivate={busy ? undefined : props.onActivate}
      onSecondary={props.onSecondary}
    >
      {busy ? (
        <>
          <span className="sh-spinner" data-sh-size="sm" aria-hidden="true" />
          {props.busy}
        </>
      ) : (
        <>
          {props.icon}
          {props.children}
          {showCount ? <ShCount value={props.count as number} tone="accent" /> : null}
        </>
      )}
    </ShFocusable>
  );
}
