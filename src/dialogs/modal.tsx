import { createElement, useCallback, useId, useState } from "react";
import type { ComponentType, ReactElement, ReactNode } from "react";
import { ShFocusable, TabArea, useTabArea } from "../focus";
import { callerContent, openInHostModal, useMember, useSh } from "../provider";
import type { ShContextValue } from "../provider";

export interface ShModalProps {
  title: ReactNode;
  description?: ReactNode;
  /** Free content (search, list of choices, fields); it scrolls while the rest stays. */
  children?: ReactNode;
  /** Wide buttons side by side at the bottom (ShButton shape="wide", or a ShButtonSet). */
  actions?: ReactNode;
  /** A band under the title that stays while the body scrolls (an editor's preview). */
  strip?: ReactNode;
  /** Usually a ShPillTabs, under the title and the strip; L1 and R1 switch them while focus is in
   *  the modal. */
  tabs?: ReactNode;
  /** `regular` by default; `full` takes all the space there is. */
  size?: "narrow" | "regular" | "wide" | "full";
  /** B, Escape or the host closing the modal. */
  onCancel?: () => void;
  /** Passed by the host's modal stack. */
  closeModal?: () => void;
  /** @deprecated Use `size="wide"`. */
  wide?: boolean;
}

/** A modal with free content, inside the host's dialog frame when it has one. */
export function ShModal(p: ShModalProps) {
  const ctx = useSh();
  const titleId = useId();
  const tabs = useTabArea();
  const size = p.size ?? (p.wide ? "wide" : undefined);
  const cancel = () => {
    p.onCancel?.();
    p.closeModal?.();
  };
  const dialog = (
    <ShFocusable
      className="sh-modal"
      data-sh-size={size && size !== "regular" ? size : undefined}
      role="dialog"
      aria-labelledby={titleId}
      onCancel={cancel}
      onBumper={tabs.step}
    >
      <TabArea slot={tabs.slot}>
        <h2 className="sh-modal__title" id={titleId}>
          {p.title}
        </h2>
        {p.description ? <div className="sh-modal__desc">{p.description}</div> : null}
        {p.strip ? <div className="sh-modal__strip">{p.strip}</div> : null}
        {p.tabs ? <div className="sh-modal__tabs">{p.tabs}</div> : null}
        {p.children ? <div className="sh-modal__body">{p.children}</div> : null}
        {p.actions ? (
          <ShFocusable className="sh-modal__actions" flow="horizontal">
            {p.actions}
          </ShFocusable>
        ) : null}
      </TabArea>
    </ShFocusable>
  );
  return useFramed(ctx, dialog, p.closeModal, p.onCancel);
}

// Steam's modal stack sits outside the plugin's tree: what the library draws there needs a root
// of its own for the scoped CSS.
export const scoped = (ctx: ShContextValue, content: ReactNode) =>
  createElement(
    "div",
    {
      className: "sh-root",
      "data-sh-plugin": ctx.pluginId ?? "",
      "data-sh-surface": "modal",
      "data-sh-input": ctx.input,
      "data-sh-density": ctx.density,
    },
    content,
  );

// The dialog inside the host's frame when it has one, else the dialog alone. A frame that throws,
// or that the port holds no more, leaves the dialog where it was, in the root the frame held.
export function useFramed(
  ctx: ShContextValue,
  dialog: ReactElement,
  closeModal?: () => void,
  onCancel?: () => void,
) {
  const Root = ctx.ui.dialogs?.DialogFrame as ComponentType<Record<string, unknown>> | undefined;
  const [framed] = useState(Boolean(Root));
  return useMember(
    ctx.ui,
    "dialogs.DialogFrame",
    Root && createElement(Root, { closeModal, onCancel }, scoped(ctx, callerContent(dialog))),
    () => (framed ? scoped(ctx, dialog) : dialog),
  );
}

/**
 * Returns `open(element)`, which shows a `ShModal` through the host's `dialogs.open`; it returns false
 * when the host has no modal stack, and the caller renders the element in place.
 */
export function useShModal(): (element: ReactElement) => boolean {
  const ctx = useSh();
  return useCallback(
    (element: ReactElement) => openInHostModal(ctx, element, Boolean(ctx.ui.dialogs?.DialogFrame)),
    [ctx],
  );
}
