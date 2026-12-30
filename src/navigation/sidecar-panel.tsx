import type { ReactNode } from "react";
import { ShFocusable, TabArea, useTabArea } from "../focus";
import { cx } from "../kernel";

/** Props of {@link ShSidecarPanel}. */
export interface ShSidecarPanelProps {
  /** Above the tabs: a title with its actions (ShQamHeader) or a person (ShPersonHeader). */
  header?: ReactNode;
  /** Usually a ShSidecarTabs. */
  tabs: ReactNode;
  /** Optional row under the tabs (filters, search); its controls form one D-pad row. */
  toolbar?: ReactNode;
  /** The scrolling body under the toolbar, one vertical focus group. */
  children?: ReactNode;
  /**
   * Keeps the body's content a row's side inset from the edges, for content with no inset of its
   * own, such as rows made for a Quick Access section; the library's rows carry theirs.
   */
  inset?: boolean;
  /** Accessible name of the panel region. */
  ariaLabel?: string;
  /** Extra class on the panel. */
  className?: string;
}

/** A side panel's frame: an optional header, the tabs, an optional toolbar, then a scrolling
 *  body. L1 and R1 switch its tabs wherever focus is in the panel. */
export function ShSidecarPanel(p: ShSidecarPanelProps) {
  const tabs = useTabArea();
  return (
    <ShFocusable
      className={cx("sh-sidecar", p.className)}
      role="region"
      aria-label={p.ariaLabel}
      onBumper={tabs.step}
      focusWithin
    >
      <TabArea slot={tabs.slot}>
        {p.header}
        {p.tabs}
        {p.toolbar ? (
          <ShFocusable className="sh-sidecar__toolbar" flow="horizontal">
            {p.toolbar}
          </ShFocusable>
        ) : null}
        <ShFocusable
          className={cx("sh-sidecar__body", p.inset && "sh-sidecar__body--inset")}
          flow="vertical"
        >
          {p.children}
        </ShFocusable>
      </TabArea>
    </ShFocusable>
  );
}
