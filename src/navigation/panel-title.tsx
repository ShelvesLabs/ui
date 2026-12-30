import type { ReactNode } from "react";

/** Props of {@link ShPanelTitle}. */
export interface ShPanelTitleProps {
  /** The panel's name, on one line. */
  title: ReactNode;
  /** Controls after the name (buttons, a tag), ending where the panel's rows end. */
  children?: ReactNode;
}

/** The title over a panel in a tab of the plugin's own, in the size and place of the client's tab
 *  titles. */
export function ShPanelTitle(p: ShPanelTitleProps) {
  return (
    <div className="sh-panel-title">
      <span className="sh-panel-title__name">{p.title}</span>
      {p.children}
    </div>
  );
}
