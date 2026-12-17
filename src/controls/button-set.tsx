import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode, RefObject } from "react";
import { ShFocusable } from "../focus";

/** Props of {@link ShButtonSet}. */
export interface ShButtonSetProps {
  /** `end` by default, as a dialog's footer or an Add under a list. @default "end" */
  align?: "start" | "center" | "end";
  /** `wide` puts the gap between blocks between the buttons. */
  gap?: "normal" | "wide";
  /** The buttons share the whole width, as a dialog's pair does. */
  fill?: boolean;
  /** The buttons. */
  children?: ReactNode;
}

const px = (value: string | undefined) => Number.parseFloat(value ?? "") || 0;

const PAD = "--sh-btn-pad-x";

interface Layout {
  readonly stacked: boolean;
  // The padding a compact row's buttons shrink to, or null at their full padding.
  readonly pad: number | null;
}

// Whether the buttons have to stack: they do when they do not fit side by side, each at its own
// width (its label and padding, and at least the action width) or, sharing the width, each at the
// widest one's. In compact density the buttons first give up padding, down to none, and stack only
// when their labels alone do not fit. The widths are read with every button at its own width and
// full padding for a moment, so a row and a stack give the same answer. Undefined while there is
// nothing to read: no width yet (not drawn, or hidden) or no library stylesheet yet in the set's
// document (a provider adds it after mount).
function layoutOf(set: HTMLElement): Layout | undefined {
  const room = set.clientWidth;
  const style = set.ownerDocument.defaultView?.getComputedStyle(set);
  if (!room || style?.display !== "flex") return undefined;
  const buttons = Array.from(set.children) as HTMLElement[];
  if (buttons.length < 2) return { stacked: false, pad: null };
  set.style.removeProperty(PAD);
  set.setAttribute("data-sh-measure", "");
  const widths = buttons.map((button) => button.offsetWidth);
  set.removeAttribute("data-sh-measure");
  const gaps = px(style.columnGap) * (widths.length - 1);
  const fits = (each: number[]) =>
    (set.hasAttribute("data-sh-fill")
      ? Math.max(...each) * each.length
      : each.reduce((sum, width) => sum + width, 0)) +
      gaps <=
    room;
  if (fits(widths)) return { stacked: false, pad: null };
  if (set.closest("[data-sh-density]")?.getAttribute("data-sh-density") !== "compact")
    return { stacked: true, pad: null };
  const pad = px(style.getPropertyValue(PAD));
  const least = px(style.getPropertyValue("--sh-action-min-w"));
  for (let less = Math.ceil(pad) - 1; less >= 0; less--) {
    if (fits(widths.map((width) => Math.max(width - 2 * (pad - less), least))))
      return { stacked: false, pad: less };
  }
  return { stacked: true, pad: null };
}

// The shrunk padding goes on the set itself, where the buttons inside read it.
function place(set: HTMLElement, setStacked: (stacked: boolean) => void): void {
  const next = layoutOf(set);
  if (next === undefined) return;
  if (next.pad === null) set.style.removeProperty(PAD);
  else set.style.setProperty(PAD, `${next.pad}px`);
  setStacked(next.stacked);
}

// Read again after every render, which can change the buttons and their labels, and whenever the
// set's size changes, as its room does without a render (a panel and a column, a density).
function useStacked(ref: RefObject<HTMLElement | null>): boolean {
  const [stacked, setStacked] = useState(false);
  useLayoutEffect(() => {
    if (ref.current) place(ref.current, setStacked);
  });
  useEffect(() => {
    const set = ref.current;
    // The set's own window: a panel's document is not the one the plugin's code runs in.
    const Observer = set?.ownerDocument.defaultView?.ResizeObserver;
    if (!set || !Observer) return undefined;
    const observer = new Observer(() => place(set, setStacked));
    observer.observe(set);
    return () => observer.disconnect();
  }, [ref]);
  return stacked;
}

/**
 * Buttons side by side in one horizontal focus group, each at least the action width. Where they
 * do not fit side by side they stack at the set's width, one vertical focus group, so the D-pad
 * moves the way the buttons are drawn. In compact density the buttons narrow their padding before
 * they stack.
 */
export function ShButtonSet(p: ShButtonSetProps) {
  const ref = useRef<HTMLElement>(null);
  const stacked = useStacked(ref);
  return (
    <ShFocusable
      className="sh-btn-set"
      elementRef={ref}
      flow={stacked ? "vertical" : "horizontal"}
      data-sh-stacked={stacked ? "true" : undefined}
      data-sh-align={p.align && p.align !== "end" ? p.align : undefined}
      data-sh-gap={p.gap === "wide" ? "wide" : undefined}
      data-sh-fill={p.fill ? "true" : undefined}
    >
      {p.children}
    </ShFocusable>
  );
}
