import type { ReactNode } from "react";
import { ShCount, ShHairline } from "../controls";
import { cx } from "../kernel";
import { ShSpinner } from "./progress";

/** Props of {@link ShSection}. */
export interface ShSectionProps {
  /** The header text; with no title and no `headerControl`, no header is drawn. */
  title?: ReactNode;
  /** Drawn before the title. */
  icon?: ReactNode;
  /** A count after the title. */
  count?: number | string;
  /** Accessible text for the count ("4 plugins"). */
  countLabel?: string;
  /** `panel`: the Quick Access group title (the default). `page`: a settings page's subheader.
   *  `list`: the count in gray and a line to the end. `detail`: an app page's section, with an
   *  optional `aside` column on wide pages. */
  variant?: "panel" | "page" | "list" | "detail";
  /** A loading ring beside the title while true. */
  loading?: boolean;
  /** Accessible name of the loading ring; without it the ring is hidden. */
  loadingLabel?: string;
  /** Small text under the content (hints, "Button combos are changed in Controls"). */
  note?: ReactNode;
  /** A control at the end of the header line (a view switch, a small action). */
  headerControl?: ReactNode;
  /** With `detail`, a column at the end of pages at least 960 px wide, under the body below. */
  aside?: ReactNode;
  /** The section's rows. */
  children?: ReactNode;
  /** Extra class on the section. */
  className?: string;
}

/** A titled group of rows; `ShCollapsible` is the one that folds. */
export function ShSection(p: ShSectionProps) {
  const variant = p.variant ?? "panel";
  const header = p.title || p.headerControl;
  return (
    <section
      className={cx("sh-section", p.className)}
      data-sh-variant={variant === "panel" ? undefined : variant}
    >
      {header ? (
        <div className="sh-section__header">
          {p.icon ? <span className="sh-row__icon">{p.icon}</span> : null}
          {p.title ? <span className="sh-section__title">{p.title}</span> : null}
          {p.loading ? <ShSpinner size="xs" label={p.loadingLabel} /> : null}
          {p.count != null ? <ShCount value={p.count} label={p.countLabel} /> : null}
          {variant === "list" ? <ShHairline /> : null}
          {p.headerControl ? <span className="sh-section__control">{p.headerControl}</span> : null}
        </div>
      ) : null}
      {variant === "detail" && p.aside ? (
        <div className="sh-section__detail">
          <div className="sh-section__body">{p.children}</div>
          <div className="sh-section__aside">{p.aside}</div>
        </div>
      ) : (
        p.children
      )}
      {p.note ? <p className="sh-section__note">{p.note}</p> : null}
    </section>
  );
}
