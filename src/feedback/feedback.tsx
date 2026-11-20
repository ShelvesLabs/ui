import type { ReactNode } from "react";
import type { ShState } from "../kernel";
import { ShButton } from "../controls";

export interface ShAction {
  label: ReactNode;
  onActivate: () => void;
}

export interface ShBannerProps {
  /** `off` is neutral; the tone is also carried by the border, and the title says it. */
  state?: ShState | "info";
  /** Drawn at the start, in the state's tone. */
  icon?: ReactNode;
  /** What happened. */
  title: ReactNode;
  /** What was already done about it. */
  children?: ReactNode;
  /** The one main action. */
  action?: ShAction;
}

/** The client's warning box: what happened, what was done, one main button. */
export function ShBanner(p: ShBannerProps) {
  const state = p.state && p.state !== "info" ? p.state : undefined;
  return (
    <div className="sh-banner" data-sh-state={state} role={state === "danger" ? "alert" : "status"}>
      {p.icon ? <span className="sh-banner__icon">{p.icon}</span> : null}
      <span className="sh-banner__content">
        <span className="sh-banner__title">{p.title}</span>
        {p.children ? <span className="sh-banner__body">{p.children}</span> : null}
        {p.action ? (
          <ShButton variant="primary" onActivate={p.action.onActivate}>
            {p.action.label}
          </ShButton>
        ) : null}
      </span>
    </div>
  );
}

export interface ShStatusLineProps {
  state: ShState;
  /** The state in words ("Up to date", "Update ready"); always visible next to the dot. */
  label: ReactNode;
  /** Plain-text state for the dot's tooltip and assistive tech when `label` is not a string. */
  stateText?: string;
  /** Second line ("Last checked: 23m"). */
  detail?: ReactNode;
  /** Button on the right ("Check now"). */
  action?: ReactNode;
}

/** A dot and a text state, with an optional detail line and action; the state text is the dot's
 *  tooltip, and hidden text for assistive tech when the label does not already say it. */
export function ShStatusLine(p: ShStatusLineProps) {
  const text = p.stateText ?? (typeof p.label === "string" ? p.label : p.state);
  return (
    <div className="sh-status" data-sh-state={p.state}>
      <div className="sh-status__text">
        <span className="sh-status__label">
          <span className="sh-dot" data-sh-state={p.state} aria-hidden="true" title={text} />
          {text !== p.label ? <span className="sh-sr-only">{text}</span> : null}
          <span>{p.label}</span>
        </span>
        {p.detail ? <span className="sh-status__detail">{p.detail}</span> : null}
      </div>
      {p.action}
    </div>
  );
}

export interface ShEmptyStateProps {
  icon?: ReactNode;
  title: ReactNode;
  body?: ReactNode;
  action?: ShAction;
}

export function ShEmptyState(p: ShEmptyStateProps) {
  return (
    <div className="sh-empty">
      {p.icon ? <span className="sh-empty__icon">{p.icon}</span> : null}
      <span className="sh-empty__title">{p.title}</span>
      {p.body ? <span className="sh-empty__body">{p.body}</span> : null}
      {p.action ? <ShButton onActivate={p.action.onActivate}>{p.action.label}</ShButton> : null}
    </div>
  );
}
