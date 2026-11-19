import type { CSSProperties, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { cx } from "../kernel";
import { TabArea, useTabArea } from "../navigation";

export interface ShSidecarPanelProps {
  /** Usually a ShSidecarTabs. */
  tabs: ReactNode;
  /** Optional row under the tabs (filters, search); its controls form one D-pad row. */
  toolbar?: ReactNode;
  children?: ReactNode;
  ariaLabel?: string;
  className?: string;
}

/** Sidecar frame: tabs on top, optional toolbar, then a scrolling body. L1 and R1 switch its tabs
 *  wherever focus is in the panel. */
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

export interface ShIdentityProps {
  icon?: ReactNode;
  /** Icon tile background (CSS color or gradient). */
  iconBg?: string;
  title: ReactNode;
  /** "1.2.0 · Example Studio · Example Author". */
  meta?: ReactNode;
  /** Badges under the title. */
  tags?: ReactNode;
}

/** Plugin identity block (sidecar plugin tab, "About this copy"). */
export function ShIdentity(p: ShIdentityProps) {
  const style = p.iconBg ? ({ "--sh-icon-bg": p.iconBg } as CSSProperties) : undefined;
  return (
    <div className="sh-identity">
      <div className="sh-identity__top">
        {p.icon ? (
          <span className="sh-plugin-icon sh-identity__icon" style={style}>
            {p.icon}
          </span>
        ) : null}
        <div className="sh-identity__text">
          <span className="sh-identity__title">{p.title}</span>
          {p.meta ? <span className="sh-identity__meta">{p.meta}</span> : null}
        </div>
      </div>
      {p.tags ? <div className="sh-chips">{p.tags}</div> : null}
    </div>
  );
}
