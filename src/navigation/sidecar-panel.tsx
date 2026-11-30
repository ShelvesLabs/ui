import type { ReactNode } from "react";
import { ShFocusable, TabArea, useTabArea } from "../focus";
import { cx } from "../kernel";

export interface ShSidecarPanelProps {
  /** Usually a ShSidecarTabs. */
  tabs: ReactNode;
  /** Optional row under the tabs (filters, search); its controls form one D-pad row. */
  toolbar?: ReactNode;
  children?: ReactNode;
  ariaLabel?: string;
  className?: string;
}

/** A side panel's frame: tabs on top, optional toolbar, then a scrolling body. L1 and R1 switch
 *  its tabs wherever focus is in the panel. */
export function ShSidecarPanel(p: ShSidecarPanelProps) {
  const tabs = useTabArea();
  return (
    <ShFocusable
      className={cx("sh-sidecar", p.className)}
      role="region"
      aria-label={p.ariaLabel}
      onBumper={tabs.step}
    >
      <TabArea slot={tabs.slot}>
        {p.tabs}
        {p.toolbar ? (
          <ShFocusable className="sh-sidecar__toolbar" flow="horizontal">
            {p.toolbar}
          </ShFocusable>
        ) : null}
        <div className="sh-sidecar__body">{p.children}</div>
      </TabArea>
    </ShFocusable>
  );
}
