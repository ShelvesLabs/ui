import type { CSSProperties, ReactNode } from "react";
import { cx } from "../kernel";
import { IconTile, hasText } from "./sender-tile";

/** Props of {@link ShToast}. */
export interface ShToastProps {
  /** The sender's icon. */
  icon: ReactNode;
  /** Icon tile background (CSS color or gradient). */
  iconBg?: string;
  /** The sender's name; the heading when there is no title. */
  sender: ReactNode;
  /** The heading on one line; without text, the sender's name. */
  title?: ReactNode;
  /** Shown on at most three lines. */
  body: ReactNode;
  /** Hidden text read first by assistive technology ("Notification from Game Notes"). */
  announce?: string;
}

/** A toast: the sender's icon, the heading on one line, the body on up to three, styled by the
 *  `--sh-toast-*` tokens. Inert: no focus, no action, and the pointer passes through. */
export function ShToast(p: ShToastProps) {
  return (
    <div className="sh-toast">
      <IconTile className="sh-toast__icon" bg={p.iconBg}>
        {p.icon}
      </IconTile>
      <span className="sh-toast__text">
        {p.announce ? <span className="sh-sr-only">{p.announce}</span> : null}
        <span className="sh-toast__title">{hasText(p.title) ? p.title : p.sender}</span>
        <span className="sh-toast__body">{p.body}</span>
      </span>
    </div>
  );
}

/** Props of {@link ShToastStack}. */
export interface ShToastStackProps {
  /** Toasts, oldest first: the last one sits at the stack's bottom edge. */
  children?: ReactNode;
  /** The caller places the stack (where the client shows its toasts). */
  className?: string;
  /** Inline style, usually the stack's position. */
  style?: CSSProperties;
}

/**
 * The column of toasts on screen, a polite live region that takes no focus or pointer.
 *
 * @example
 * ```tsx
 * <ShToastStack style={{ position: "fixed", right: 16, bottom: 16 }}>
 *   <ShToast icon={<ShIcon name="bell" />} sender="My Plugin" body="Sync finished." />
 * </ShToastStack>
 * ```
 */
export function ShToastStack(p: ShToastStackProps) {
  return (
    <div className={cx("sh-toast-stack", p.className)} style={p.style} aria-live="polite">
      {p.children}
    </div>
  );
}
