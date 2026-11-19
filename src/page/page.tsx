import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShIcon } from "../icons";
import { ShActionGroup, ShCircleButton } from "../controls";
import type { ShBackProps, ShHeaderAction } from "../controls";
import { TabArea, useTabArea } from "../navigation";

export type ShPageShellProps = ShBackProps & {
  title: ReactNode;
  /** Content between the title and the round buttons (level chip, Save/Discard). */
  headerExtra?: ReactNode;
  /** Round icon buttons on the right. */
  actions?: ReadonlyArray<ShHeaderAction>;
  /** A band under the header that stays at the top while the page scrolls (an editor's preview). */
  strip?: ReactNode;
  /** Usually a ShPillTabs. */
  tabs?: ReactNode;
  /** L1 (-1) / R1 (+1) anywhere on the page; return true when handled. Unhandled, they switch
   *  the page's tabs. */
  onBumper?: (dir: -1 | 1) => boolean;
  children?: ReactNode;
};

/** A full page: back, title, actions, an optional fixed strip and tabs over a body that is the
 *  `sh-page` size container. */
export function ShPageShell(p: ShPageShellProps) {
  const tabs = useTabArea();
  return (
    <ShFocusable className="sh-page" onBumper={(dir) => p.onBumper?.(dir) || tabs.step(dir)}>
      <TabArea slot={tabs.slot}>
        <header className="sh-page__header">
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
        </header>
        {p.strip ? <div className="sh-page__strip">{p.strip}</div> : null}
        {p.tabs ? <nav className="sh-page__tabs">{p.tabs}</nav> : null}
        <div className="sh-page__body">{p.children}</div>
      </TabArea>
    </ShFocusable>
  );
}

/** Two columns when the page body is at least 960 px wide; below, `left` then `right`. */
export function ShColumns(p: { left: ReactNode; right?: ReactNode }) {
  return (
    <div className="sh-columns">
      <div className="sh-column">{p.left}</div>
      {p.right ? <div className="sh-column">{p.right}</div> : null}
    </div>
  );
}
