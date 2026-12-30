import type { ReactNode } from "react";
import type { ShState } from "../kernel";
import { ShFocusable } from "../focus";

type ChipBase = {
  /** The chip's text. */
  label: ReactNode;
  /** An icon before the text. */
  icon?: ReactNode;
  /** A ▾ after the text, for a chip that opens a choice. */
  caret?: boolean;
  /** Drawn as chosen, as in a filter bar. */
  selected?: boolean;
  /** A, click, Enter or Space. */
  onActivate?: () => void;
};

/** A removable chip needs an accessible name for its remove action. */
export type ShChipProps = ChipBase &
  (
    | {
        /** B or Escape, and A when there is no `onActivate`; draws the ✕. */
        onRemove: () => void;
        /** The remove action's accessible name ("Remove Racing"). */
        removeLabel: string;
      }
    | { onRemove?: undefined; removeLabel?: string }
  );

/** A chip; with `onRemove`, B or Escape removes it, and so does A when it has no other action. */
export function ShChip(props: ShChipProps) {
  const activate = props.onActivate ?? props.onRemove;
  return (
    <ShFocusable
      as="button"
      className="sh-chip"
      data-sh-selected={props.selected ? "true" : undefined}
      onActivate={activate}
      onCancel={props.onRemove}
      aria-label={props.onRemove && !props.onActivate ? props.removeLabel : undefined}
    >
      {props.icon}
      <span>{props.label}</span>
      {props.caret ? (
        <span className="sh-caret" aria-hidden="true">
          ▾
        </span>
      ) : null}
      {props.onRemove ? (
        <span className="sh-chip__remove" aria-hidden="true">
          ✕
        </span>
      ) : null}
    </ShFocusable>
  );
}

/** Tag tones, named by meaning; a plugin maps its own item kinds onto them. */
export type ShTagTone = "neutral" | "accent" | "info" | "ok" | "warning" | "danger";

/** Colored type tag. The text is the meaning; color only reinforces it. */
export function ShTag(props: {
  /** The tag's text. */
  label: ReactNode;
  /** The color it reinforces the text with; neutral by default. */
  tone?: ShTagTone;
  /** Takes its fill and letters from `--sh-tag-fill` and `--sh-tag-fill-text`, where they are set. */
  filled?: boolean;
  /** A longer text shown on hover. */
  title?: string;
}) {
  return (
    <span
      className="sh-tag"
      data-sh-tone={props.tone ?? "neutral"}
      data-sh-filled={props.filled || undefined}
      title={props.title}
    >
      {props.label}
    </span>
  );
}

/** Small counter pill (section totals, unread notifications). */
export function ShCount(props: {
  /** The count on show. */
  value: number | string;
  /** Accent for a count that asks for attention; neutral by default. */
  tone?: "neutral" | "accent";
  /** What the count means for assistive tech ("3 unread"). */
  label?: string;
}) {
  return (
    <span className="sh-count" data-sh-tone={props.tone} aria-label={props.label}>
      {props.value}
    </span>
  );
}

/** Health dot. Each state has its own shape, and `label` is always present for assistive tech. */
export function ShDot(props: {
  /** The health it shows, which sets its shape and color. */
  state: ShState;
  /** The state in words, read by assistive tech and shown on hover. */
  label: string;
}) {
  return (
    <>
      <span className="sh-dot" data-sh-state={props.state} aria-hidden="true" title={props.label} />
      <span className="sh-sr-only">{props.label}</span>
    </>
  );
}
