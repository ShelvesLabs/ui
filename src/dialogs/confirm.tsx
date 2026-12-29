import { createElement, useCallback, useId, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { ShFocusable, useFocusReturn } from "../focus";
import { ShButton } from "../controls";
import {
  DialogRoot,
  openInHostModal,
  showInHostModal,
  useBeforeClose,
  useDialogClose,
  useMember,
  useSh,
} from "../provider";
import type { ShDialogHandle, ShDialogPlace } from "../provider";
import { confirmOnStart } from "./modal";

/**
 * Props of {@link ShConfirm}, and of {@link openShConfirm}.
 *
 * @example
 * ```tsx
 * <ShConfirm title="Remove the rule?" confirmLabel="Remove" cancelLabel="Cancel" destructive onConfirm={remove} />
 * ```
 */
export interface ShConfirmProps {
  /** The question ("Install Clock Overlay?"). */
  title: ReactNode;
  /** A line under the question. */
  description?: ReactNode;
  /** Text of the confirm button. */
  confirmLabel: string;
  /** Without it the dialog has the confirm button alone; B still runs `onCancel`. */
  cancelLabel?: string;
  /** Runs when the user confirms. */
  onConfirm: () => void;
  /** Runs on the cancel button or B. */
  onCancel?: () => void;
  /** Optional third button between cancel and confirm. */
  middle?: { label: string; onActivate: () => void };
  /** Draws the confirm button as a danger action. */
  destructive?: boolean;
  /** The focus starts on the cancel button, for a confirm that loses something: one more press of
   *  A or B then keeps it. */
  cancelFirst?: boolean;
  /** While set, the confirm button shows a loading ring and this text, and neither a button nor
   *  B runs anything. The host's prompt has no such state: a confirm that may turn busy opens
   *  through `useShModal`, as the library's own. */
  busy?: string;
  /** Content under the description (a toggle and its note). */
  children?: ReactNode;
  /** The confirm button stays a stop that runs nothing, by itself and by ≡. */
  confirmDisabled?: boolean;
  /** Footer text for ≡ (`START`), which then confirms from anywhere in the dialog. */
  confirmHint?: string;
  /** Passed by the host's modal stack; called after any button. */
  closeModal?: () => void;
}

// The host's prompt takes none of these, so a confirm with any of them is the library's own.
const ownParts = (p: ShConfirmProps) =>
  p.children != null ||
  p.cancelLabel === undefined ||
  Boolean(p.confirmDisabled || p.confirmHint || p.cancelFirst);

function hostConfirmProps(p: ShConfirmProps): Record<string, unknown> {
  return {
    strTitle: p.title,
    strDescription: p.description,
    strOKButtonText: p.confirmLabel,
    strCancelButtonText: p.cancelLabel,
    strMiddleButtonText: p.middle?.label,
    onMiddleButton: p.middle?.onActivate,
    onOK: p.onConfirm,
    onCancel: p.onCancel,
    bDestructiveWarning: p.destructive,
    closeModal: p.closeModal,
  };
}

/** A one-decision dialog: the host's confirm prompt, or the same layout drawn in place without
 *  it. A prompt that throws gives its place to that layout. */
export function ShConfirm(p: ShConfirmProps) {
  const ctx = useSh();
  const titleId = useId();
  const closeModal = useDialogClose(p.closeModal);
  const returnRef = useFocusReturn(!closeModal);
  const own = ownParts(p);
  const HostConfirm = own
    ? undefined
    : (ctx.ui.dialogs?.ConfirmPrompt as ComponentType<Record<string, unknown>> | undefined);
  const [prompted] = useState(Boolean(HostConfirm));
  const beforeClose = useBeforeClose();

  const finish = (fn?: () => void) => () => {
    if (p.busy) return;
    beforeClose(fn)?.();
    closeModal?.();
  };
  const confirm = p.confirmDisabled ? () => undefined : finish(p.onConfirm);
  const onPress = confirmOnStart(ctx.ui, p.confirmHint ? confirm : undefined);
  const layout = () => (
    <ShFocusable
      elementRef={returnRef}
      className="sh-confirm"
      role="dialog"
      aria-labelledby={titleId}
      onCancel={finish(p.onCancel)}
      onPress={onPress}
      menuLabel={p.confirmHint}
    >
      <h2 className="sh-confirm__title" id={titleId}>
        {p.title}
      </h2>
      {p.description ? <div className="sh-confirm__body">{p.description}</div> : null}
      {p.children != null ? <div className="sh-confirm__extra">{p.children}</div> : null}
      <ShFocusable className="sh-confirm__actions" flow="horizontal">
        {p.cancelLabel !== undefined ? (
          <ShButton
            shape="wide"
            autoFocus={p.cancelFirst}
            disabled={Boolean(p.busy)}
            onActivate={finish(p.onCancel)}
          >
            {p.cancelLabel}
          </ShButton>
        ) : null}
        {p.middle ? (
          <ShButton
            shape="wide"
            disabled={Boolean(p.busy)}
            onActivate={finish(p.middle.onActivate)}
          >
            {p.middle.label}
          </ShButton>
        ) : null}
        <ShButton
          shape="wide"
          variant={p.destructive ? "danger" : "primary"}
          busy={p.busy}
          disabled={p.confirmDisabled}
          onActivate={confirm}
        >
          {p.confirmLabel}
        </ShButton>
      </ShFocusable>
    </ShFocusable>
  );
  return useMember(
    ctx.ui,
    "dialogs.ConfirmPrompt",
    HostConfirm && createElement(HostConfirm, hostConfirmProps({ ...p, closeModal })),
    // The prompt opens on the host's modal stack, outside the plugin's root.
    () => (prompted ? <DialogRoot value={ctx}>{layout()}</DialogRoot> : layout()),
  );
}

/**
 * Returns `open(props)`, which shows a `ShConfirm` through the host's `dialogs.open`; it returns false
 * when the host has no modal stack or does not open it, and the caller renders `<ShConfirm>` in
 * place.
 */
export function useShConfirm(): (props: ShConfirmProps) => boolean {
  const ctx = useSh();
  return useCallback(
    (props: ShConfirmProps) =>
      openInHostModal(ctx, createElement(ShConfirm, props), promptFits(ctx.ui, props)),
    [ctx],
  );
}

const promptFits = (ui: ShDialogPlace["ui"], props: ShConfirmProps) =>
  Boolean(ui.dialogs?.ConfirmPrompt) && !ownParts(props);

/**
 * Shows a `ShConfirm` through the host's `dialogs.open` from anywhere, a root's context or the
 * host's port with the plugin id giving the place. Null when the host has no modal stack or does
 * not open it.
 */
export function openShConfirm(place: ShDialogPlace, props: ShConfirmProps): ShDialogHandle | null {
  return showInHostModal(place, createElement(ShConfirm, props), promptFits(place.ui, props));
}
