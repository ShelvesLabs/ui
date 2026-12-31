import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { HostUiPort } from "../host-port";
import { useSh } from "../provider";
import { takePress } from "./press";

// Whether the host gives a focus target, so the gamepad navigation is the client's.
export const hasFocusTarget = (ui: HostUiPort): boolean => Boolean(ui.focus?.FocusTarget);

/**
 * B or Escape closing what is open: under a host it is taken on the press too, since the callback
 * alone leaves the client free to go back out of the panel as well.
 */
export const closeOnCancel = (ui: HostUiPort, close: () => void) => ({
  onCancel: close,
  onPress: hasFocusTarget(ui) ? takePress("CANCEL", close) : undefined,
});

/** The same for the trigger of a list or menu, only while it is open. */
export function useCloseOnCancel(open: boolean, close: () => void) {
  const { ui } = useSh();
  return open ? closeOnCancel(ui, close) : {};
}

// Whether the document's focus is on the element or inside it.
const holdsFocus = (element: Element): boolean => {
  const active = element.ownerDocument.activeElement;
  return active !== null && element.contains(active);
};

// Whether the host says it moved the focus; a failing request is a refusal.
function hostMoved(ui: HostUiPort, element: Element): boolean {
  try {
    return Boolean(ui.focus?.moveTo?.(element));
  } catch {
    return false;
  }
}

/**
 * Puts focus on `element` through the host's focus request, then through the element's own focus
 * when the document's focus is not on it: the host has none, refuses, throws, or says it took it
 * while the document's focus stays elsewhere, as after a mouse press. One attempt; true when the
 * document's focus is then on the element or inside it, or the host says it took it; false for an
 * element that is not in the document, or when nothing took it.
 */
export function focusElement(ui: HostUiPort, element: Element | null | undefined): boolean {
  if (!element?.isConnected) return false;
  const moved = hostMoved(ui, element);
  if (moved && holdsFocus(element)) return true;
  try {
    (element as HTMLElement).focus();
  } catch {
    return moved;
  }
  return moved || holdsFocus(element);
}

/**
 * A reference for a focus stop's `elementRef` that moves the focus to it once, after its first
 * draw, while `ask` is true then; a stop that starts asking later does not take the focus.
 */
export function useShFocusAtMount(ask = true): (element: HTMLElement | null) => void {
  const { ui } = useSh();
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [asked] = useState(ask);
  useEffect(() => {
    if (asked && element) focusElement(ui, element);
  }, [asked, element === null]);
  return setElement;
}

/**
 * Moves focus to the first `entry` inside `list`, the one that is `current` when there is one, each
 * time `opened` turns to a new truthy value: a new port while it stays open keeps the entry the
 * user is on.
 */
export function useFocusOnOpen(
  opened: unknown,
  list: RefObject<HTMLElement | null>,
  entry: string,
  current = "",
) {
  const { ui } = useSh();
  const last = useRef<unknown>(null);
  useEffect(() => {
    if (opened && opened !== last.current) {
      const all = list.current;
      focusElement(ui, all?.querySelector(entry + current) ?? all?.querySelector(entry));
    }
    last.current = opened;
  }, [opened, ui]);
}

/**
 * A reference for a dialog drawn in place: when it goes with focus inside it, focus moves back to
 * the element that held it when the dialog came, if that one is still in the document.
 */
export function useFocusReturn(inPlace: boolean) {
  const { ui } = useSh();
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const own = ref.current;
    const before = own?.ownerDocument.activeElement;
    // The body, or anything around the dialog or in it, is no focus to give back.
    if (!inPlace || !own || !before || before.contains(own) || own.contains(before)) {
      return undefined;
    }
    return () => {
      if (before.isConnected && own.contains(own.ownerDocument.activeElement))
        focusElement(ui, before);
    };
  }, []);
  return ref;
}
