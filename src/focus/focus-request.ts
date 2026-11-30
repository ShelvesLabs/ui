import { useEffect, useState } from "react";
import type { HostUiPort } from "../host-port";
import { useSh } from "../provider";

// Whether the host gives a focus target, so the gamepad navigation is the client's.
export const hasFocusTarget = (ui: HostUiPort): boolean => Boolean(ui.focus?.FocusTarget);

/**
 * Puts focus on `element` through the host's focus request, or through the element's own focus
 * when the host has none, does not take it, or throws. One attempt; false when nothing took it.
 */
export function focusElement(ui: HostUiPort, element: Element | null | undefined): boolean {
  if (!element) return false;
  try {
    if (ui.focus?.moveTo?.(element)) return true;
  } catch {
    // A failing host request falls back to the element's own focus.
  }
  try {
    (element as HTMLElement).focus();
    return true;
  } catch {
    return false;
  }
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
