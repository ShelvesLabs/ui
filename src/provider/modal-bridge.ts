import { createContext, createElement, useContext, useLayoutEffect } from "react";
import type { ReactElement, ReactNode } from "react";
import { useClientLook } from "./client-look";
import { ShContextBridge } from "./context";
import type { ShContextValue } from "./context";
import { askHost } from "./host-answer";
import { RootElement } from "./kept-focus";
import { forcedLookOf } from "./look";
import { PortRevision, usePortRevision } from "./port-notices";
import { useHeldStyles } from "./provider";

/** Where a dialog opens from outside a render: a root's context (`useSh()`), or the host's port
 *  with the plugin id and the stylesheet text the dialog holds where the host draws it. */
export type ShDialogPlace = Pick<ShContextValue, "ui" | "pluginId"> &
  Partial<Pick<ShContextValue, "input" | "density" | "css" | "look">>;

/** A dialog on the host's modal stack. */
export interface ShDialogHandle {
  /** Takes the dialog off the stack; once it is drawn, if it is not yet. */
  close(): void;
}

/** What a dialog draws, or a function that draws it given its close. */
export type ShDialogContent = ReactElement | ((close: () => void) => ReactElement);

// The host hands its close callback to the element it shows, at its first draw, or answers it to
// the call that opened it; a close asked before then waits for it. A dialog has one end: the first
// callback of its caller that runs, or the close the caller or the library asked for.
function closeSlot() {
  let host: (() => void) | undefined;
  let asked = false;
  let closed = false;
  let ended = false;
  const leave = () => {
    asked = true;
    if (closed || !host) return;
    closed = true;
    host();
  };
  return {
    refused: false,
    /** The host's own pieces close the dialog before or after they run its callback. */
    leave,
    close() {
      ended = true;
      leave();
    },
    take(own?: () => void, answered?: () => void) {
      host = own ?? host ?? answered;
      if (asked) leave();
    },
    /** Runs `run` unless the dialog has ended, and ends it when it is the `last`. */
    end(run: () => void, last: boolean) {
      if (ended) return;
      ended = last;
      run();
    },
  };
}

type Slot = ReturnType<typeof closeSlot>;

const DialogSlot = /* @__PURE__ */ createContext<Slot | undefined>(undefined);

/** The caller's close callback, or else the one the host's opener gave the dialog around it. */
export function useDialogClose(own?: () => void): (() => void) | undefined {
  const opened = useContext(DialogSlot);
  return own ?? opened?.close;
}

/**
 * How a dialog ends. `close` is {@link useDialogClose}'s and `leave` the same for the host's frame
 * or prompt; `end` makes a callback of the caller's one that does nothing after the dialog ended.
 * A caller that closes the dialog itself may keep it open, so its callbacks end nothing. Outside
 * the host's stack the callbacks are as they are.
 */
export function useDialogEnd(own?: () => void) {
  const opened = useContext(DialogSlot);
  return {
    close: own ?? opened?.close,
    leave: own ?? opened?.leave,
    end: (run?: () => void) => (opened && run ? () => opened.end(run, !own) : run),
  };
}

/** The plugin root of library markup on the host's modal stack, outside the plugin's tree: the
 *  context's attributes, and its stylesheet held in the document the host draws it in. `stacked`
 *  marks a root the stack holds directly, with no frame of the host's around it, which places its
 *  dialog itself. */
export function DialogRoot(p: { value: ShContextValue; stacked?: boolean; children?: ReactNode }) {
  const { value } = p;
  const ref = useHeldStyles(value.css);
  const style = useClientLook(value.ui);
  const revision = usePortRevision(value.ui);
  return createElement(
    "div",
    {
      ref,
      className: "sh-root",
      style,
      "data-sh-plugin": value.pluginId ?? "",
      "data-sh-surface": "modal",
      "data-sh-stack": p.stacked ? "true" : undefined,
      "data-sh-input": value.input,
      "data-sh-density": value.density,
      "data-sh-look": value.look,
      "data-sh-look-forced": value.lookForced ? value.look : undefined,
    },
    createElement(
      RootElement.Provider,
      { value: ref },
      createElement(PortRevision.Provider, { value: revision }, p.children),
    ),
  );
}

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
  const content = p.native
    ? element
    : createElement(DialogRoot, { value: p.value, stacked: true }, element);
  if (slot.refused) return null;
  return createElement(
    ShContextBridge,
    { value: p.value },
    createElement(DialogSlot.Provider, { value: slot }, content),
  );
}

/**
 * Shows a dialog through the host's `dialogs.open`, with the place's context and the close the
 * host gives it; `native` marks the host's own dialog, drawn without a library root. Null when the
 * host has no modal stack or does not open it.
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
    ...place,
    input: place.input ?? "gamepad",
    look: forced ?? place.look,
    lookForced: forced !== null,
  };
  const slot = closeSlot();
  const answer = askHost(() => open(createElement(Opened, { value, slot, native, content })));
  // A host may have taken the dialog all the same: it is asked to let it go, now or once it draws it.
  if (!answer) {
    slot.refused = true;
    slot.close();
    return null;
  }
  slot.take(undefined, answer.close);
  return { close: slot.close };
}

/**
 * Shows `element` through the host's `dialogs.open`, keeping the library context; library markup
 * (`native` false) gets a scoped root so its styles apply. False when the host opens nothing.
 */
export function openInHostModal(
  ctx: ShContextValue,
  element: ReactElement,
  native: boolean,
): boolean {
  return showInHostModal(ctx, element, native) !== null;
}
