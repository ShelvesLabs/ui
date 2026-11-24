import { createElement, useCallback, useId, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShButton } from "../controls";
import { openInHostModal, useMember, useSh } from "../provider";
import { scoped } from "./modal";

export interface ShConfirmProps {
  /** The question ("Install Clock Overlay?"). */
  title: ReactNode;
  description?: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel?: () => void;
  /** Optional third button between cancel and confirm. */
  middle?: { label: string; onActivate: () => void };
  destructive?: boolean;
  /** While set, the confirm button shows a loading ring and this text, and neither a button nor
   *  B runs anything. The host's prompt has no such state: a confirm that may turn busy opens
   *  through `useShModal`, as the library's own. */
  busy?: string;
  /** Passed by the host's modal stack; called after any button. */
  closeModal?: () => void;
}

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
  const HostConfirm = ctx.ui.dialogs?.ConfirmPrompt as
    | ComponentType<Record<string, unknown>>
    | undefined;
  const [prompted] = useState(Boolean(HostConfirm));

  const finish = (fn?: () => void) => () => {
    if (p.busy) return;
    fn?.();
    p.closeModal?.();
  };
  const own = () => (
    <ShFocusable
      className="sh-confirm"
      role="dialog"
      aria-labelledby={titleId}
      onCancel={finish(p.onCancel)}
    >
      <h2 className="sh-confirm__title" id={titleId}>
        {p.title}
      </h2>
      {p.description ? <div className="sh-confirm__body">{p.description}</div> : null}
      <ShFocusable className="sh-confirm__actions" flow="horizontal">
        <ShButton shape="wide" disabled={Boolean(p.busy)} onActivate={finish(p.onCancel)}>
          {p.cancelLabel}
        </ShButton>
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
          onActivate={finish(p.onConfirm)}
        >
          {p.confirmLabel}
        </ShButton>
      </ShFocusable>
    </ShFocusable>
  );
  return useMember(
    ctx.ui,
    "dialogs.ConfirmPrompt",
    HostConfirm && createElement(HostConfirm, hostConfirmProps(p)),
    // The prompt opens on the host's modal stack, outside the plugin's root.
    () => (prompted ? scoped(ctx, own()) : own()),
  );
}

/**
 * Returns `open(props)`, which shows a `ShConfirm` through the host's `dialogs.open`; it returns false
 * when the host has no modal stack, and the caller renders `<ShConfirm>` in place.
 */
export function useShConfirm(): (props: ShConfirmProps) => boolean {
  const ctx = useSh();
  return useCallback(
    (props: ShConfirmProps) =>
      openInHostModal(ctx, createElement(ShConfirm, props), Boolean(ctx.ui.dialogs?.ConfirmPrompt)),
    [ctx],
  );
}
