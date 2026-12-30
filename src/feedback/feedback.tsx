import type { ReactNode } from "react";
import type { ShState } from "../kernel";
import { ShFocusable } from "../focus";
import { ShButton, ShButtonSet } from "../controls";
import { useShIndent } from "../provider";

/** A button's text and what it runs; used by {@link ShBanner} and {@link ShEmptyState}. */
export interface ShAction {
  /** The button's text. */
  label: ReactNode;
  /** Called when the button is activated. */
  onActivate: () => void;
}

/** Props of {@link ShBanner}. */
export interface ShBannerProps {
  /** `off` is neutral; the tone is also carried by the border, and the title says it. */
  state?: ShState | "info";
  /** Drawn at the start, in the state's tone. */
  icon?: ReactNode;
  /** What happened. */
  title: ReactNode;
  /** What was already done about it. */
  children?: ReactNode;
  /** The main action. */
  action?: ShAction;
  /** Up to three more, as secondary buttons after the main one. */
  more?: ReadonlyArray<ShAction>;
  /** Without an action, a focus stop of its own, so the D-pad reaches it in a page of text. */
  focusable?: boolean;
}

/** The client's warning box: what happened, what was done, one main button. */
export function ShBanner(p: ShBannerProps) {
  const state = p.state && p.state !== "info" ? p.state : undefined;
  const attrs = {
    className: "sh-banner",
    "data-sh-state": state,
    role: state === "danger" ? "alert" : "status",
  };
  const content = (
    <>
      {p.icon ? <span className="sh-banner__icon">{p.icon}</span> : null}
      <span className="sh-banner__content">
        <span className="sh-banner__title">{p.title}</span>
        {p.children ? <span className="sh-banner__body">{p.children}</span> : null}
        {p.action && p.more?.length ? (
          <ShButtonSet align="start">
            <ShButton variant="primary" onActivate={p.action.onActivate}>
              {p.action.label}
            </ShButton>
            {p.more.slice(0, 3).map((a, at) => (
              <ShButton key={at} onActivate={a.onActivate}>
                {a.label}
              </ShButton>
            ))}
          </ShButtonSet>
        ) : p.action ? (
          <ShButton variant="primary" onActivate={p.action.onActivate}>
            {p.action.label}
          </ShButton>
        ) : null}
      </span>
    </>
  );
  // A banner with an action is reached by its button.
  return p.focusable && !p.action ? (
    <ShFocusable {...attrs} focusable>
      {content}
    </ShFocusable>
  ) : (
    <div {...attrs}>{content}</div>
  );
}

/** Props of {@link ShStatusLine}. */
export interface ShStatusLineProps {
  /** Sets the dot's tone. */
  state: ShState;
  /** The state in words ("Up to date", "Update ready"); always visible next to the dot. */
  label: ReactNode;
  /** Plain-text state for the dot's tooltip and assistive tech when `label` is not a string. */
  stateText?: string;
  /** Second line ("Last checked: 23m"). */
  detail?: ReactNode;
  /** Button on the right ("Check now"). */
  action?: ReactNode;
  /** Drawn in the state's tone in place of the dot, as a sync line's cloud. */
  icon?: ReactNode;
}

// The nesting level as the rows' attribute writes it, none at the page's own level.
const indentOf = (level: number) => (level ? String(Math.min(level, 3)) : undefined);

/** A dot and a text state, with an optional detail line and action; the state text is the dot's
 *  tooltip, and hidden text for assistive tech when the label does not already say it. Among a
 *  toggle row's children it starts where their rows' text does. */
export function ShStatusLine(p: ShStatusLineProps) {
  const text = p.stateText ?? (typeof p.label === "string" ? p.label : p.state);
  const indent = indentOf(useShIndent());
  return (
    <div className="sh-status" data-sh-state={p.state} data-sh-indent={indent}>
      <div className="sh-status__text">
        <span className="sh-status__label">
          {p.icon ? (
            <span className="sh-status__icon" aria-hidden="true" title={text}>
              {p.icon}
            </span>
          ) : (
            <span className="sh-dot" data-sh-state={p.state} aria-hidden="true" title={text} />
          )}
          {text !== p.label ? <span className="sh-sr-only">{text}</span> : null}
          <span>{p.label}</span>
        </span>
        {p.detail ? <span className="sh-status__detail">{p.detail}</span> : null}
      </div>
      {p.action}
    </div>
  );
}

/** Props of {@link ShEmptyState}. */
export interface ShEmptyStateProps {
  /** Drawn above the title. */
  icon?: ReactNode;
  /** What is empty, in words. */
  title: ReactNode;
  /** A line saying why, or what to do next. */
  body?: ReactNode;
  /** A button under the text; absent, none is drawn. */
  action?: ShAction;
}

/**
 * What a list or page shows when it has nothing: an icon, a title, a line of body and an
 * optional button.
 *
 * @example
 * ```tsx
 * <ShEmptyState
 *   title="No items yet"
 *   body="Items you add show up here."
 *   action={{ label: "Add an item", onActivate: add }}
 * />
 * ```
 */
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
