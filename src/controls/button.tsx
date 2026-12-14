import type { ReactNode } from "react";
import { ShFocusable, useShFocusAtMount } from "../focus";
import type { ShHints } from "../focus";
import { ShCount } from "./chip";

/** Props of {@link ShButton}. */
export interface ShButtonProps {
  /** The button's text. */
  children?: ReactNode;
  /** Drawn before the text, or alone in a `square` button. */
  icon?: ReactNode;
  /** `primary` and `danger` show their color when focused. */
  variant?: "secondary" | "primary" | "danger" | "ghost";
  /** `square`: icon button (QAM header). `wide`: full-width modal button. */
  shape?: "default" | "square" | "wide";
  /** `start` puts the icon and label at the button's start, for choices drawn as buttons. */
  align?: "start";
  /** Counter shown inside the button (unread notifications). */
  count?: number;
  /** Required when the button shows only an icon. */
  ariaLabel?: string;
  /** Still a focus stop, drawn faded, and runs nothing. */
  disabled?: boolean;
  /** Stands for the page already open: faded, announced as current, and runs nothing. */
  current?: boolean;
  /** While set, a loading ring and this text replace the content and the button runs nothing. */
  busy?: string;
  /** A, click, Enter or Space; not run while the button is disabled, current or busy. */
  onActivate: () => void;
  /** X on the button. */
  onSecondary?: () => void;
  /** Footer text for A. */
  okLabel?: string;
  /** Footer texts for other buttons. */
  hints?: ShHints;
  /** Takes the focus once, when it mounts. */
  autoFocus?: boolean;
}

/**
 * A button that is a gamepad focus stop; it shows the icon, the text and the count, and a loading ring while busy.
 *
 * @example
 * ```tsx
 * <ShButton variant="primary" onActivate={save}>Save</ShButton>
 * ```
 */
export function ShButton(props: ShButtonProps) {
  const showCount = typeof props.count === "number" && props.count > 0;
  const busy = Boolean(props.busy);
  const focusRef = useShFocusAtMount(props.autoFocus);
  return (
    <ShFocusable
      as="button"
      className="sh-btn"
      data-sh-variant={props.variant ?? "secondary"}
      data-sh-shape={props.shape && props.shape !== "default" ? props.shape : undefined}
      data-sh-align={props.align}
      aria-label={props.ariaLabel}
      aria-busy={busy || undefined}
      aria-current={props.current ? "page" : undefined}
      title={props.ariaLabel}
      disabled={props.disabled}
      focusable
      onActivate={busy || props.current ? undefined : props.onActivate}
      onSecondary={props.onSecondary}
      okLabel={props.okLabel}
      hints={props.hints}
      elementRef={props.autoFocus ? focusRef : undefined}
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
