import type { ReactNode } from "react";
import { ShFocusable, TabArea, useTabArea } from "../focus";
import { ShIcon } from "../icons";
import { ShActionGroup, ShCircleButton } from "../controls";
import type { ShBackProps, ShHeaderAction } from "../controls";

/** Props of {@link ShPageShell}; the back button shows when `onBack` is given. */
export type ShPageShellProps = ShBackProps & {
  /** The page's title, in the header. */
  title: ReactNode;
  /** Content between the title and the round buttons (level chip, Save/Discard). */
  headerExtra?: ReactNode;
  /** Round icon buttons on the right. */
  actions?: ReadonlyArray<ShHeaderAction>;
  /** A band under the header that stays at the top while the page scrolls (an editor's preview). */
  strip?: ReactNode;
  /** Usually a ShPillTabs. */
  tabs?: ReactNode;
  /** The header, the strip and the tabs stay together at the top while the body scrolls under
   *  them; without it only the strip stays. */
  fixedTop?: boolean;
  /** Usually a ShNavList: a column at the page's start, as the client's settings have. */
  nav?: ReactNode;
  /** On a wide screen the body stops at 80 times the text's size, `--sh-page-body-max`, in the
   *  middle of the page; without it the body takes the page's width. */
  centered?: boolean;
  /** L1 (-1) / R1 (+1) anywhere on the page; return true when handled. Unhandled, they switch
   *  the page's tabs. */
  onBumper?: (dir: -1 | 1) => boolean;
  /** The page's body. */
  children?: ReactNode;
};

/** A full page: back, title, actions, an optional fixed strip and tabs over a body that is the
 *  `sh-page` size container, with an optional navigation column beside them. */
export function ShPageShell(p: ShPageShellProps) {
  const tabs = useTabArea();
  const top = (
    <>
      <ShFocusable className="sh-page__header" flow="horizontal">
        {p.onBack ? (
          <ShCircleButton
            icon={<ShIcon name="back" />}
            label={p.backLabel}
            size="lg"
            onActivate={p.onBack}
          />
        ) : null}
        <h1 className="sh-page__title">{p.title}</h1>
        {p.headerExtra ? <div className="sh-page__extra">{p.headerExtra}</div> : null}
        <ShActionGroup actions={p.actions} variant="round" />
      </ShFocusable>
      {p.strip ? <div className="sh-page__strip">{p.strip}</div> : null}
      {p.tabs ? <nav className="sh-page__tabs">{p.tabs}</nav> : null}
    </>
  );
  const content = (
    <>
      {p.fixedTop ? <div className="sh-page__top">{top}</div> : top}
      <div className="sh-page__body" data-sh-centered={p.centered}>
        {p.children}
      </div>
    </>
  );
  return (
    <ShFocusable
      className="sh-page"
      data-sh-nav={p.nav ? "true" : undefined}
      onBumper={(dir) => p.onBumper?.(dir) || tabs.step(dir)}
    >
      <TabArea slot={tabs.slot}>
        {p.nav ? (
          <>
            <div className="sh-page__nav">{p.nav}</div>
            <div className="sh-page__main">{content}</div>
          </>
        ) : (
          content
        )}
      </TabArea>
    </ShFocusable>
  );
}

/** Two columns when the page body is at least 960 px wide; below, `left` then `right`. The D-pad
 *  goes through a column top to bottom, and to the other one as it sits, beside or below. */
export function ShColumns(p: {
  /** The first column, and the top one on a narrow page. */
  left: ReactNode;
  /** The second column; without it `left` takes the whole width. */
  right?: ReactNode;
}) {
  return (
    <ShFocusable className="sh-columns" flow="grid">
      <ShFocusable className="sh-column" flow="vertical">
        {p.left}
      </ShFocusable>
      {p.right ? (
        <ShFocusable className="sh-column" flow="vertical">
          {p.right}
        </ShFocusable>
      ) : null}
    </ShFocusable>
  );
}
