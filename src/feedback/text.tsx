import type { ReactNode } from "react";
import { ShFocusable } from "../focus";

const STYLES = {
  heading: "sh-text-title",
  subheading: "sh-text-heading",
  paragraph: "sh-text-body",
} as const;

/** Props of {@link ShTextBlock}. */
export interface ShTextBlockProps {
  /** `paragraph` by default. @default "paragraph" */
  kind?: keyof typeof STYLES;
  /** The text. */
  children?: ReactNode;
}

/** One piece of reading text, a focus stop without an action, so the D-pad moves through a page
 *  of text a block at a time. */
export function ShTextBlock(p: ShTextBlockProps) {
  const kind = p.kind ?? "paragraph";
  const Tag = kind === "heading" ? "h2" : kind === "subheading" ? "h3" : "p";
  return (
    <ShFocusable className="sh-text-block" data-sh-kind={kind} focusable>
      <Tag className={STYLES[kind]}>{p.children}</Tag>
    </ShFocusable>
  );
}

/** Items of reading text, each a focus stop with a bullet. */
export function ShTextList(p: {
  /** The items, each its own focus stop. */
  items: ReadonlyArray<ReactNode>;
  /** The list's name for assistive tech. */
  ariaLabel?: string;
}) {
  return (
    <ul className="sh-text-list" aria-label={p.ariaLabel}>
      {p.items.map((item, i) => (
        <ShFocusable key={i} as="li" className="sh-text-block sh-text-body" focusable>
          <span className="sh-text-list__bullet" aria-hidden="true" />
          <span>{item}</span>
        </ShFocusable>
      ))}
    </ul>
  );
}
