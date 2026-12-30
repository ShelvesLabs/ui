import { useEffect, useRef } from "react";
import type { ReactNode, TransitionEvent } from "react";
import { cx } from "../kernel";

/** Props of {@link ShScrollingText}. */
export interface ShScrollingTextProps {
  /** The text, on one line. */
  children?: ReactNode;
  /** Added to the text's box. */
  className?: string;
}

// The stylesheet sets this property on the text while the focus stop around it holds the focus, or
// the row around it holds it within, and changes it in 1 ms. The end of that transition tells the
// text that the focus came or went, so nothing listens while it rests.
const FOCUS_PROPERTY = "--sh-scrolling-focus";
// The same selectors as the stylesheet's, for a text whose row has the focus when it mounts.
export const FOCUSED_TEXT = [
  ":where([data-sh-plugin]) :is(.sh-focus, .gpfocus, :focus-visible:where(:not([data-sh-target]))) .sh-scrolling-text",
  ":where([data-sh-plugin]) .sh-row:is(.sh-focus, .gpfocus, .sh-focus-within, .gpfocuswithin, :focus-within:where(:not([data-sh-target]))) .sh-scrolling-text",
].join(", ");

const PX_PER_S = 40;
const START_MS = 1000;
const HOLD_MS = 1500;
const BACK_MS = 500;
const AT_REST = "translateX(0)";

interface Motion {
  box: HTMLElement;
  by: number;
  sizes?: ResizeObserver;
  moving?: Animation;
}

// At rest at the start, at a constant speed to the end, held there, and quickly back.
function loop(by: number) {
  const across = (by / PX_PER_S) * 1000;
  const duration = START_MS + across + HOLD_MS + BACK_MS;
  const end = `translateX(${-by}px)`;
  const keyframes: Keyframe[] = [
    { offset: 0, transform: AT_REST },
    { offset: START_MS / duration, transform: AT_REST },
    { offset: (START_MS + across) / duration, transform: end },
    { offset: (START_MS + across + HOLD_MS) / duration, transform: end, easing: "ease-in-out" },
    { offset: 1, transform: AT_REST },
  ];
  return { keyframes, duration };
}

// The part of the line the box cuts off. Layout widths leave the transform out, so a read while
// the line moves gives the same answer.
function hidden(box: HTMLElement): number {
  const line = box.firstElementChild as HTMLElement | null;
  const by = line ? line.offsetWidth - box.clientWidth : 0;
  return by > 1 ? by : 0;
}

function move(box: HTMLElement, by: number): Animation | undefined {
  const line = box.firstElementChild as HTMLElement;
  const { keyframes, duration } = loop(by);
  return line.animate?.(keyframes, { duration, iterations: Infinity });
}

function follow(m: Motion) {
  const by = hidden(m.box);
  if (by === m.by) return;
  m.by = by;
  m.moving?.cancel();
  m.box.toggleAttribute("data-sh-moving", by > 0);
  m.moving = by > 0 ? move(m.box, by) : undefined;
}

// The animation lives outside the stylesheet, which stills motion only for its own rules: the text
// asks the system itself. The box is read once it is laid out, and again when its size changes.
function start(m: Motion) {
  const view = m.box.ownerDocument.defaultView;
  if (m.sizes || view?.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const Sizes = view?.ResizeObserver;
  if (!Sizes) return follow(m);
  m.sizes = new Sizes(() => follow(m));
  m.sizes.observe(m.box);
}

function stop(m: Motion) {
  m.sizes?.disconnect();
  m.sizes = undefined;
  m.moving?.cancel();
  m.moving = undefined;
  m.by = 0;
  m.box.removeAttribute("data-sh-moving");
}

const sync = (m: Motion) => (m.box.matches(FOCUSED_TEXT) ? start(m) : stop(m));

/**
 * A text on one line, cut with an ellipsis. While the focus stop around it has the focus, or the
 * row around it holds the focus within, a text that does not fit moves at a steady speed to its
 * end, stays there a moment and goes back, over and over; it stops and goes back to its start when
 * the focus leaves. Under reduced motion it stays still.
 */
export function ShScrollingText(p: ShScrollingTextProps) {
  const box = useRef<HTMLSpanElement>(null);
  const motion = useRef<Motion | null>(null);
  useEffect(() => {
    if (!box.current) return undefined;
    const m: Motion = { box: box.current, by: 0 };
    motion.current = m;
    sync(m);
    return () => stop(m);
  }, []);
  const onTransitionEnd = (e: TransitionEvent<HTMLSpanElement>) => {
    const m = motion.current;
    if (m && e.target === e.currentTarget && e.propertyName === FOCUS_PROPERTY) sync(m);
  };
  return (
    <span
      ref={box}
      className={cx("sh-scrolling-text", p.className)}
      onTransitionEnd={onTransitionEnd}
    >
      <span className="sh-scrolling-text__line">{p.children}</span>
    </span>
  );
}
