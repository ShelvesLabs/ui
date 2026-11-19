import type { ReactNode } from "react";
import type { ShBadgeKind, ShState } from "../kernel";
import { ShFocusable } from "../focus";

type ChipBase = {
  label: ReactNode;
  icon?: ReactNode;
  caret?: boolean;
  selected?: boolean;
  onActivate?: () => void;
};

/** A removable chip needs an accessible name for its remove action. */
export type ShChipProps = ChipBase &
  ({ onRemove?: undefined; removeLabel?: string } | { onRemove: () => void; removeLabel: string });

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
export function ShTag(props: { label: ReactNode; tone?: ShTagTone; title?: string }) {
  return (
    <span className="sh-tag" data-sh-tone={props.tone ?? "neutral"} title={props.title}>
      {props.label}
    </span>
  );
}

/**
 * `extension` marks a package that a format extension handles: `label` is that extension's own
 * badge label and `title` names the extension.
 */
export type ShBadgeProps =
  | { kind: Exclude<ShBadgeKind, "extension">; label: ReactNode; title?: string }
  | { kind: "extension"; label: ReactNode; title: string };

/** Compatibility level or trust badge for a plugin. */
export function ShBadge(props: ShBadgeProps) {
  return (
    <span className="sh-badge" data-sh-kind={props.kind} title={props.title}>
      {props.label}
    </span>
  );
}

/** Small counter pill (section totals, unread notifications). */
export function ShCount(props: {
  value: number | string;
  tone?: "neutral" | "accent";
  label?: string;
}) {
  return (
    <span className="sh-count" data-sh-tone={props.tone} aria-label={props.label}>
      {props.value}
    </span>
  );
}

/** Health dot. Each state has its own shape, and `label` is always present for assistive tech. */
export function ShDot(props: { state: ShState; label: string }) {
  return (
    <>
      <span className="sh-dot" data-sh-state={props.state} aria-hidden="true" title={props.label} />
      <span className="sh-sr-only">{props.label}</span>
    </>
  );
}
