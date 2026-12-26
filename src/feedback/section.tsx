import type { ReactNode } from "react";
import { ShCount, ShHairline } from "../controls";
import { cx } from "../kernel";
import { callerContent, setOnly, textOrNone, useClientMember } from "../provider";
import { ShSpinner } from "./progress";

/** Props of {@link ShSection}. */
export interface ShSectionProps {
  /** The library's own piece, even where the host's port holds the client's. */
  own?: boolean;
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
   *  optional `aside` column on wide pages. `tab`: a small title for a section inside one of the
   *  client's own tabs, never the client's group. Its look needs a root around it as every piece's
   *  does, and its lines take the height of the text around them: a `ShProvider` with
   *  `style={{ lineHeight: "inherit" }}` passes the tab's on. */
  variant?: "panel" | "page" | "list" | "detail" | "tab";
  /** With `tab` only, a quiet text after the title, or under it where they do not fit on a line. */
  meta?: ReactNode;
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

const noteOf = (note: ReactNode) => (note ? <p className="sh-section__note">{note}</p> : null);

// The client's group has a text title and nothing else in its header, and no page, list, detail or
// tab form. The rows go in a box of the library's inside it, which insets what sits in it as a
// section of the library's does.
function groupProps(p: ShSectionProps) {
  const plain =
    (p.variant ?? "panel") === "panel" &&
    textOrNone(p.title) &&
    setOnly(p, "title children note variant");
  if (!plain) return undefined;
  return {
    title: p.title,
    children: callerContent(
      <div className="sh-section-rows">
        {p.children}
        {noteOf(p.note)}
      </div>,
    ),
  };
}

/** A titled group of rows; `ShCollapsible` is the one that folds. The client's group when the
 *  host lends it and the section is a panel's with a text title and nothing beside it. */
export function ShSection(p: ShSectionProps) {
  return useClientMember("page.ControlGroup", groupProps(p), <OwnSection {...p} />);
}

const headerPart = (className: string, content: ReactNode) =>
  content ? <span className={className}>{content}</span> : null;

const sectionStatus = (p: ShSectionProps) => (
  <>
    {p.loading ? <ShSpinner size="xs" label={p.loadingLabel} /> : null}
    {p.count != null ? <ShCount value={p.count} label={p.countLabel} /> : null}
  </>
);

function sectionHeader(p: ShSectionProps) {
  if (!p.title && !p.headerControl) return null;
  return (
    <div className="sh-section__header">
      {headerPart("sh-row__icon", p.icon)}
      {headerPart("sh-section__title", p.title)}
      {p.variant === "tab" ? headerPart("sh-section__meta", p.meta) : null}
      {sectionStatus(p)}
      {p.variant === "list" ? <ShHairline /> : null}
      {headerPart("sh-section__control", p.headerControl)}
    </div>
  );
}

function sectionBody(p: ShSectionProps) {
  if (p.variant !== "detail" || !p.aside) return p.children;
  return (
    <div className="sh-section__detail">
      <div className="sh-section__body">{p.children}</div>
      <div className="sh-section__aside">{p.aside}</div>
    </div>
  );
}

function OwnSection(p: ShSectionProps) {
  return (
    <section
      className={cx("sh-section", p.className)}
      data-sh-variant={p.variant === "panel" ? undefined : p.variant}
    >
      {sectionHeader(p)}
      {sectionBody(p)}
      {noteOf(p.note)}
    </section>
  );
}
