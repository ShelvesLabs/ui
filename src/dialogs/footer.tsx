import type { ReactNode } from "react";
import { ShButton, ShButtonSet } from "../controls";

/** Props of {@link ShDialogButtons}. */
export interface ShDialogButtonsProps {
  /** The text of the button that leaves. */
  cancelLabel: ReactNode;
  /** The text of the main action. */
  confirmLabel: ReactNode;
  /** Called when the cancel button is activated. */
  onCancel: () => void;
  /** Called when the main button is activated. */
  onConfirm: () => void;
  /** While set, a loading ring and this text take the main button's place, and neither button
   *  does anything. */
  busy?: string;
  /** The main action deletes or undoes: drawn in the danger color. */
  destructive?: boolean;
  /** The main button stays on show and in reach, and does nothing, as `ShConfirm`'s. */
  confirmDisabled?: boolean;
}

/** The foot of a dialog: cancel and the main action, wide and side by side. */
export function ShDialogButtons(p: ShDialogButtonsProps) {
  return (
    <ShButtonSet fill>
      <ShButton shape="wide" disabled={Boolean(p.busy)} onActivate={p.onCancel}>
        {p.cancelLabel}
      </ShButton>
      <ShButton
        shape="wide"
        variant={p.destructive ? "danger" : "primary"}
        busy={p.busy}
        disabled={p.confirmDisabled}
        onActivate={p.onConfirm}
      >
        {p.confirmLabel}
      </ShButton>
    </ShButtonSet>
  );
}

/** Props of {@link ShFolderRow}. */
export interface ShFolderRowProps {
  /** The folder's path, broken anywhere to fit. */
  path: ReactNode;
  /** What changes it, a browse button. */
  children?: ReactNode;
}

/** A folder's path beside the button that changes it. */
export function ShFolderRow(p: ShFolderRowProps) {
  return (
    <div className="sh-folder-row">
      <span className="sh-folder-row__path">{p.path}</span>
      {p.children}
    </div>
  );
}
