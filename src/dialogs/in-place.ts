import { useRef, useState } from "react";
import type { ReactElement } from "react";
import { useSh } from "../provider";
import type { ShDialogHandle } from "../provider";
import { openShModal } from "./modal";

/** Options of {@link useShDialogs}. */
export interface ShDialogsOptions {
  /** Called as a dialog is drawn in place of the page. */
  onCover?: () => void;
  /** Called as that dialog goes, once for each `onCover`. */
  onUncover?: () => void;
}

/** What {@link useShDialogs} answers. */
export interface ShDialogs {
  /** The dialog to draw in place of the page; null with none, or with one on the host's stack. */
  held: ReactElement | null;
  /** Opens a dialog, given its close: on the host's modal stack, else in place of the page,
   *  where it takes the place of the one held. */
  open(dialog: (close: () => void) => ReactElement): ShDialogHandle;
  /** Takes away the dialog held in place. */
  close(): void;
}

/**
 * One dialog over the page at a time: on the host's modal stack where it has one, held for the
 * page to draw in its place otherwise.
 *
 * @example
 * ```tsx
 * const dialogs = useShDialogs();
 * const rename = () => dialogs.open((close) => <ShModal title="Rename" onCancel={close} />);
 * return dialogs.held ?? <Page onRename={rename} />;
 * ```
 */
export function useShDialogs(options: ShDialogsOptions = {}): ShDialogs {
  const place = useSh();
  const [held, setHeld] = useState<ReactElement | null>(null);
  const covered = useRef(false);
  const close = () => {
    if (!covered.current) return;
    covered.current = false;
    options.onUncover?.();
    setHeld(null);
  };
  const hold = (dialog: (close: () => void) => ReactElement) => {
    if (!covered.current) options.onCover?.();
    covered.current = true;
    setHeld(dialog(close));
    return { close };
  };
  return {
    held,
    close,
    open: (dialog) => openShModal(place, dialog) ?? hold(dialog),
  };
}
