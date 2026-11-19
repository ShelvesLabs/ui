import type { ReactNode } from "react";
import { ShCount } from "../controls";
import { cx } from "../kernel";

export interface ShSectionProps {
  title?: ReactNode;
  icon?: ReactNode;
  count?: number | string;
  countLabel?: string;
  /** Small text under the content (hints, "Button combos are changed in Controls"). */
  note?: ReactNode;
  /** A control at the end of the header line (a view switch, a small action). */
  headerControl?: ReactNode;
  children?: ReactNode;
  className?: string;
}

/** A titled group of rows; `ShCollapsible` is the one that folds. */
export function ShSection(p: ShSectionProps) {
  return (
    <section className={cx("sh-section", p.className)}>
      {p.title || p.headerControl ? (
        <div className="sh-section__header">
          {p.icon ? <span className="sh-row__icon">{p.icon}</span> : null}
          {p.title ? <span className="sh-section__title">{p.title}</span> : null}
          {p.count != null ? <ShCount value={p.count} label={p.countLabel} /> : null}
          {p.headerControl ? <span className="sh-section__control">{p.headerControl}</span> : null}
        </div>
      ) : null}
      {p.children}
      {p.note ? <p className="sh-section__note">{p.note}</p> : null}
    </section>
  );
}
