import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShActionGroup } from "../controls";
import type { ShHeaderAction } from "../controls";
import { ShProgress } from "../feedback";

/** One fact of a {@link ShStatusBar}: a label over its value. */
export interface ShStatusFact {
  /** Stable key of the fact. */
  id: string;
  /** What the fact is. */
  label: ReactNode;
  /** The fact's value, as the caller writes it. */
  value: ReactNode;
  /** A small icon before the label. */
  icon?: ReactNode;
}

/** Props of {@link ShStatusBar}. */
export interface ShStatusBarProps {
  /** The main button, such as a launch button. */
  main: ReactNode;
  /** Label-over-value facts shown after the main button. */
  facts?: ReadonlyArray<ShStatusFact>;
  /** Icon actions at the end of the band. */
  actions?: ReadonlyArray<ShHeaderAction>;
}

/** A detail page's band: the main button, facts as label over value, and icon actions. */
export function ShStatusBar(p: ShStatusBarProps) {
  return (
    <div className="sh-status-bar">
      <div className="sh-status-bar__main">{p.main}</div>
      {p.facts?.length ? (
        <dl className="sh-status-bar__facts">
          {p.facts.map((f) => (
            <div key={f.id} className="sh-status-bar__fact">
              {f.icon ? <span className="sh-status-bar__icon">{f.icon}</span> : null}
              <dt className="sh-status-bar__label">{f.label}</dt>
              <dd className="sh-status-bar__value">{f.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <ShActionGroup actions={p.actions} variant="square" className="sh-status-bar__actions" />
    </div>
  );
}

interface ItemActions {
  /** A on the item. */
  onActivate?: () => void;
  /** Y on the item. */
  onOptions?: () => void;
  /** Footer text for A. */
  okLabel?: string;
  /** Footer text for Y. */
  optionsLabel?: string;
}

/** Props of {@link ShProgressRow}. */
export interface ShProgressRowProps extends ItemActions {
  /** An art box or an icon tile at the start. */
  art?: ReactNode;
  /** Name of the item; also names the progress bar when it is text. */
  title: ReactNode;
  /** A line under the title. */
  description?: ReactNode;
  /** How far the item is, in the unit of `max`. */
  value?: number;
  /** What a full bar stands for. */
  max?: number;
  /** The progress in words ("12 of 30", "1.2 GB of 4 GB"). */
  valueText?: string;
  /** At the end of the bar's line: a date, a speed. */
  meta?: ReactNode;
  /** Shown in place of the bar once done ("Unlocked 3 May"). */
  doneText?: ReactNode;
  /** Replaces the bar with `doneText`. */
  done?: boolean;
  /** Not reached yet: the art is faded. */
  locked?: boolean;
}

/** One focus stop for an item that advances, such as an achievement or a download. */
export function ShProgressRow(p: ShProgressRowProps) {
  return (
    <ShFocusable
      className="sh-progress-row"
      data-sh-locked={p.locked ? "true" : undefined}
      focusable
      onActivate={p.onActivate}
      onOptions={p.onOptions}
      okLabel={p.okLabel}
      optionsLabel={p.optionsLabel}
    >
      {p.art ? <span className="sh-progress-row__art">{p.art}</span> : null}
      <span className="sh-progress-row__text">
        <span className="sh-progress-row__title">{p.title}</span>
        {p.description ? <span className="sh-progress-row__desc">{p.description}</span> : null}
        <span className="sh-progress-row__line">
          {p.done ? (
            <span className="sh-progress-row__done">{p.doneText}</span>
          ) : (
            <ShProgress
              label={typeof p.title === "string" ? p.title : (p.valueText ?? "")}
              value={p.value}
              max={p.max}
              valueText={p.valueText}
            />
          )}
          {!p.done && p.valueText ? (
            <span className="sh-progress-row__value" aria-hidden="true">
              {p.valueText}
            </span>
          ) : null}
          {p.meta ? <span className="sh-progress-row__meta">{p.meta}</span> : null}
        </span>
      </span>
    </ShFocusable>
  );
}

/** Props of {@link ShFeedItem}. */
export interface ShFeedItemProps extends ItemActions {
  /** An avatar or an icon at the start. */
  avatar?: ReactNode;
  /** Who did what, as the caller writes it. */
  headline: ReactNode;
  /** When it happened, as the caller writes it. */
  time?: ReactNode;
  /** The text of the entry, under the headline. */
  body?: ReactNode;
  /** An art box or a media card under the text. */
  media?: ReactNode;
}

/** One focus stop for an entry of activity. */
export function ShFeedItem(p: ShFeedItemProps) {
  return (
    <ShFocusable
      className="sh-feed-item"
      focusable
      onActivate={p.onActivate}
      onOptions={p.onOptions}
      okLabel={p.okLabel}
      optionsLabel={p.optionsLabel}
    >
      {p.avatar ? <span className="sh-feed-item__avatar">{p.avatar}</span> : null}
      <span className="sh-feed-item__text">
        <span className="sh-feed-item__head">
          <span className="sh-feed-item__headline">{p.headline}</span>
          {p.time ? <span className="sh-feed-item__time">{p.time}</span> : null}
        </span>
        {p.body ? <span className="sh-feed-item__body">{p.body}</span> : null}
        {p.media ? <span className="sh-feed-item__media">{p.media}</span> : null}
      </span>
    </ShFocusable>
  );
}
