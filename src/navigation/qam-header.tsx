import type { ReactNode } from "react";
import { ShActionGroup } from "../controls";
import type { ShHeaderAction } from "../controls";

/** Props of {@link ShQamHeader}. */
export interface ShQamHeaderProps {
  /** The panel's title. */
  title: ReactNode;
  /** Square icon buttons on the right (list, bell with counter, settings...). */
  actions?: ReadonlyArray<ShHeaderAction>;
  /** Content under the title line (status line, main toggle, chips). */
  children?: ReactNode;
}

/** QAM panel header: title plus square buttons, as in the hub and plugin tabs. */
export function ShQamHeader(p: ShQamHeaderProps) {
  return (
    <header className="sh-qam-header">
      <div className="sh-qam-header__top">
        <h2 className="sh-qam-header__title">{p.title}</h2>
        <ShActionGroup actions={p.actions} variant="square" />
      </div>
      {p.children}
    </header>
  );
}
