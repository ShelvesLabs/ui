import { createElement, useCallback, useId } from "react";
import type { ComponentType, ReactElement, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { openInHostModal, useSh } from "../provider";

export interface ShModalProps {
  title: ReactNode;
  description?: ReactNode;
  /** Free content (search, list of choices, fields). */
  children?: ReactNode;
  /** Wide buttons side by side at the bottom (ShButton shape="wide"). */
  actions?: ReactNode;
  /** B, Escape or the host closing the modal. */
  onCancel?: () => void;
  /** Passed by the host's modal stack. */
  closeModal?: () => void;
  /** Wider frame for lists (e.g. Add rule). */
  wide?: boolean;
}

/** A modal with free content, inside the host's dialog frame when it has one. */
export function ShModal(p: ShModalProps) {
  const ctx = useSh();
  const titleId = useId();
  const cancel = () => {
    p.onCancel?.();
    p.closeModal?.();
  };
  const dialog = (
    <ShFocusable
      className="sh-modal"
      data-sh-wide={p.wide ? "true" : undefined}
      role="dialog"
      aria-labelledby={titleId}
      onCancel={cancel}
    >
      <h2 className="sh-modal__title" id={titleId}>
        {p.title}
      </h2>
      {p.description ? <div className="sh-modal__desc">{p.description}</div> : null}
      {p.children ? <div className="sh-modal__body">{p.children}</div> : null}
      {p.actions ? (
        <ShFocusable className="sh-modal__actions" flow="horizontal">
          {p.actions}
        </ShFocusable>
      ) : null}
    </ShFocusable>
  );
  const Root = ctx.ui.dialogs?.DialogFrame as ComponentType<Record<string, unknown>> | undefined;
  if (!Root) return dialog;
  // Steam's modal frame sits outside the plugin's tree: the scoped CSS needs a root of its own.
  const scoped = createElement(
    "div",
    {
      className: "sh-root",
      "data-sh-plugin": ctx.pluginId ?? "",
      "data-sh-surface": "modal",
      "data-sh-input": ctx.input,
      "data-sh-density": ctx.density,
    },
    dialog,
  );
  return createElement(Root, { closeModal: p.closeModal, onCancel: p.onCancel }, scoped);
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
