import { createContext, createElement, useContext, useLayoutEffect } from "react";
import type { ReactElement, ReactNode } from "react";
import { ShContextBridge } from "./context";
import type { ShContextValue } from "./context";
import { forcedLookOf } from "./look";

/** Where a dialog opens from outside a render: a root's context (`useSh()`), or the host's port
 *  with the plugin id. */
export type ShDialogPlace = Pick<ShContextValue, "ui" | "pluginId"> &
  Partial<Pick<ShContextValue, "input" | "density" | "look">>;

/** A dialog on the host's modal stack. */
export interface ShDialogHandle {
  /** Takes the dialog off the stack; once it is drawn, if it is not yet. */
  close(): void;
}

/** What a dialog draws, or a function that draws it given its close. */
export type ShDialogContent = ReactElement | ((close: () => void) => ReactElement);

const DialogClose = /* @__PURE__ */ createContext<(() => void) | undefined>(undefined);

/** The caller's close callback, or else the one the host's opener gave the dialog around it. */
export function useDialogClose(own?: () => void): (() => void) | undefined {
  const opened = useContext(DialogClose);
  return own ?? opened;
}

// The host hands its close callback to the element it shows, at its first draw; a close asked
// before then waits for it.
function closeSlot() {
  let host: (() => void) | undefined;
  let asked = false;
  let closed = false;
  const close = () => {
    if (closed) return;
    if (!host) {
      asked = true;
      return;
    }
    closed = true;
    host();
  };
  const take = (next: (() => void) | undefined) => {
    host = next;
    if (asked) close();
  };
  return { close, take };
}

type Slot = ReturnType<typeof closeSlot>;

interface OpenedProps {
  value: ShContextValue;
  slot: Slot;
  native: boolean;
  content: ShDialogContent;
  /** Given by the host's modal stack. */
  closeModal?: () => void;
}

function Opened(p: OpenedProps) {
  const { slot } = p;
  useLayoutEffect(() => slot.take(p.closeModal));
  const element = typeof p.content === "function" ? p.content(slot.close) : p.content;
  // Library markup gets a root of its own, so its scoped styles apply on the host's stack.
  const content: ReactNode = p.native
    ? element
    : createElement(
        "div",
        {
          "data-sh-plugin": p.value.pluginId ?? "",
          "data-sh-surface": "modal",
          "data-sh-input": p.value.input,
          "data-sh-density": p.value.density,
          "data-sh-look": p.value.look,
          "data-sh-look-forced": p.value.lookForced ? p.value.look : undefined,
        },
        element,
      );
  return createElement(
    ShContextBridge,
    { value: p.value },
    createElement(DialogClose.Provider, { value: slot.close }, content),
  );
}

/**
 * Shows a dialog through the host's `dialogs.open`, with the place's context and the close the
 * host gives it; `native` marks the host's own dialog, drawn without a library root. Null when the
 * host has no modal stack.
 */
export function showInHostModal(
  place: ShDialogPlace,
  content: ShDialogContent,
  native: boolean,
): ShDialogHandle | null {
  const open = place.ui.dialogs?.open;
  if (!open) return null;
  const forced = forcedLookOf(place.ui);
  const value: ShContextValue = {
    pluginId: place.pluginId,
    ui: place.ui,
    input: place.input ?? "gamepad",
    density: place.density,
    look: forced ?? place.look,
    lookForced: forced !== null,
  };
  const slot = closeSlot();
  open(createElement(Opened, { value, slot, native, content }));
  return { close: slot.close };
}

/**
 * Shows `element` through the host's `dialogs.open`, keeping the library context; library markup
 * (`native` false) gets a scoped root so its styles apply. False when the host has no modal stack.
 */
export function openInHostModal(
  ctx: ShContextValue,
  element: ReactElement,
  native: boolean,
): boolean {
  return showInHostModal(ctx, element, native) !== null;
}
