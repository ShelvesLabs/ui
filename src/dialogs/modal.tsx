import { createElement, useCallback, useId, useState } from "react";
import type { ComponentType, ReactElement, ReactNode } from "react";
import {
  ShFocusable,
  TabArea,
  hasFocusTarget,
  takePress,
  useFocusReturn,
  useTabArea,
} from "../focus";
import type { HostUiPort } from "../host-port";
import {
  DialogRoot,
  callerContent,
  openInHostModal,
  showInHostModal,
  useDialogEnd,
  useMember,
  useSh,
} from "../provider";
import type { ShContextValue, ShDialogContent, ShDialogHandle, ShDialogPlace } from "../provider";

/**
 * Props of {@link ShModal}.
 *
 * @example
 * ```tsx
 * <ShModal title="Rename" onCancel={close} actions={<ShButton shape="wide" onActivate={close}>Done</ShButton>}>
 *   <ShTextField id="name" label="Name" value={name} onChange={setName} />
 * </ShModal>
 * ```
 */
export interface ShModalProps {
  /** The dialog's heading. */
  title: ReactNode;
  /** A control at the end of the heading's line, such as a toggle; the heading wraps beside it. */
  titleControl?: ReactNode;
  /** A line under the heading. */
  description?: ReactNode;
  /** Free content (search, list of choices, fields); it scrolls while the rest stays, but for a
   *  full modal in the client's look, which scrolls whole. */
  children?: ReactNode;
  /** Beside the body in an expanded modal at least 40em wide, and under it otherwise: the preview
   *  of what the body picks. It stays while the body scrolls. */
  aside?: ReactNode;
  /** Wide buttons side by side at the bottom (ShButton shape="wide", or a ShButtonSet). */
  actions?: ReactNode;
  /** A band under the title that stays while the body scrolls (an editor's preview). */
  strip?: ReactNode;
  /** Usually a ShPillTabs, under the title and the strip; L1 and R1 switch them while focus is in
   *  the modal. */
  tabs?: ReactNode;
  /** `regular` by default; `full` is the client's large modal in the client's look and takes all
   *  the space there is in the library's own. `expanded` is a share of the space, the same box
   *  whatever it holds, for an editor: only the body scrolls, or everything but the tabs and the
   *  actions where the space is low. */
  size?: "narrow" | "regular" | "wide" | "full" | "expanded";
  /** B, Escape or the host closing the modal. */
  onCancel?: () => void;
  /** The main action, which ≡ (`START`) runs from anywhere in the modal. */
  onConfirm?: () => void;
  /** Footer text for ≡. */
  confirmHint?: string;
  /** Passed by the host's modal stack. A caller's own takes the place of the close B, Escape and the
   *  frame run after `onCancel`: with one that does nothing the modal stays, for an editor that asks
   *  first. */
  closeModal?: () => void;
}

/** A modal with free content, inside the host's dialog frame when it has one. */
export function ShModal(p: ShModalProps) {
  const ctx = useSh();
  const titleId = useId();
  const tabs = useTabArea();
  const { close, end } = useDialogEnd(p.closeModal);
  const returnRef = useFocusReturn(!close);
  const cancel = () => {
    end(p.onCancel)?.();
    close?.();
  };
  const card = (
    <ShFocusable
      elementRef={returnRef}
      className="sh-modal"
      data-sh-size={p.size === "regular" ? undefined : p.size}
      role="dialog"
      aria-labelledby={titleId}
      onCancel={cancel}
      onBumper={tabs.step}
      onPress={confirmOnStart(ctx.ui, p.onConfirm)}
      menuLabel={p.onConfirm ? p.confirmHint : undefined}
    >
      <TabArea slot={tabs.slot}>{modalParts(p, titleId)}</TabArea>
    </ShFocusable>
  );
  // The band scrolls a full modal whole in the client's look and draws no box in the library's own.
  const dialog = p.size === "full" ? <div className="sh-modal-band">{card}</div> : card;
  return useFramed(ctx, dialog, p, p.size === "expanded");
}

// ≡ reaches a dialog only through the client's focus target; a keyboard has no such key.
export const confirmOnStart = (ui: HostUiPort, onConfirm?: () => void) =>
  onConfirm && hasFocusTarget(ui) ? takePress("START", onConfirm) : undefined;

const part = (className: string, content: ReactNode) =>
  content ? <div className={className}>{content}</div> : null;

function heading(p: ShModalProps, titleId: string) {
  const title = (
    <h2 className="sh-modal__title" id={titleId}>
      {p.title}
    </h2>
  );
  if (!p.titleControl) return title;
  return (
    <div className="sh-modal__head">
      {title}
      {p.titleControl}
    </div>
  );
}

// Each side is a group of its own, so left and right go from one to the other.
function columns(p: ShModalProps) {
  if (!p.aside) return part("sh-modal__body", p.children);
  return (
    <ShFocusable className="sh-modal__columns" flow="horizontal">
      <ShFocusable className="sh-modal__body" flow="vertical">
        {p.children}
      </ShFocusable>
      <ShFocusable className="sh-modal__aside" flow="vertical">
        {p.aside}
      </ShFocusable>
    </ShFocusable>
  );
}

function modalParts(p: ShModalProps, titleId: string) {
  return (
    <>
      {heading(p, titleId)}
      {part("sh-modal__desc", p.description)}
      {part("sh-modal__strip", p.strip)}
      {part("sh-modal__tabs", p.tabs)}
      {columns(p)}
      {p.actions ? (
        <ShFocusable className="sh-modal__actions" flow="horizontal">
          {p.actions}
        </ShFocusable>
      ) : null}
    </>
  );
}

// The client's frame has a width of its own, which this class lets go of.
const FRAME = "sh-modal-frame";

// The dialog inside the host's frame when it has one, else the dialog alone. A frame that throws,
// or that the port holds no more, leaves the dialog where it was, in the root the frame held.
export function useFramed(
  ctx: ShContextValue,
  dialog: ReactElement,
  p: Pick<ShModalProps, "closeModal" | "onCancel">,
  expanded?: boolean,
) {
  const Root = ctx.ui.dialogs?.DialogFrame as ComponentType<Record<string, unknown>> | undefined;
  const [framed] = useState(Boolean(Root));
  const { leave, end } = useDialogEnd(p.closeModal);
  return useMember(
    ctx.ui,
    "dialogs.DialogFrame",
    Root &&
      createElement(
        Root,
        {
          closeModal: leave,
          onCancel: end(p.onCancel),
          ...(expanded && { className: FRAME }),
        },
        <DialogRoot value={ctx}>{callerContent(dialog)}</DialogRoot>,
      ),
    () => (framed ? <DialogRoot value={ctx}>{dialog}</DialogRoot> : dialog),
  );
}

/**
 * Returns `open(element)`, which shows a `ShModal` through the host's `dialogs.open`; it returns false
 * when the host has no modal stack or does not open it, and the caller renders the element in place.
 */
export function useShModal(): (element: ReactElement) => boolean {
  const ctx = useSh();
  return useCallback(
    (element: ReactElement) => openInHostModal(ctx, element, Boolean(ctx.ui.dialogs?.DialogFrame)),
    [ctx],
  );
}

/**
 * Shows a modal through the host's `dialogs.open` from anywhere, a root's context or the host's
 * port with the plugin id giving the place. `dialog` may be a function of the dialog's close.
 * Null when the host has no modal stack or does not open it.
 */
export function openShModal(place: ShDialogPlace, dialog: ShDialogContent): ShDialogHandle | null {
  return showInHostModal(place, dialog, Boolean(place.ui.dialogs?.DialogFrame));
}
