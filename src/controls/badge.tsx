import type { ReactNode } from "react";
import type { ShBadgeKind } from "../kernel";

/**
 * `extension` marks a package that a format extension handles: `label` is that extension's own
 * badge label and `title` names the extension.
 */
export type ShBadgeProps =
  | {
      /** The level or trust the badge stands for; it picks the color. */
      kind: Exclude<ShBadgeKind, "extension">;
      /** The badge's text. */
      label: ReactNode;
      /** A longer text shown on hover. */
      title?: string;
    }
  | { kind: "extension"; label: ReactNode; title: string };

/** The standard's compatibility level or trust badge of a package, as a catalog shows it. */
export function ShBadge(props: ShBadgeProps) {
  return (
    <span className="sh-badge" data-sh-kind={props.kind} title={props.title}>
      {props.label}
    </span>
  );
}
