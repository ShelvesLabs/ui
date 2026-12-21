import { useLayoutEffect, useRef, useState } from "react";
import type { FocusEvent, ReactNode, RefObject } from "react";
import { ShFocusable } from "../focus";
import { ShButton } from "../controls";
import { cx } from "../kernel";

/** Props of {@link ShScrollArea}. */
export interface ShScrollAreaProps {
  /** The most it grows to, in px; past it the area scrolls. Without it the area takes the height
   *  its parent gives. */
  maxHeight?: number;
  /** Names the area as a region. */
  label?: string;
  /** `end` opens it at its end and keeps it there as content comes, while the user is there; read
   *  further up, what is on show stays put. */
  anchor?: "end";
  /** Changes when content is added at the start, such as the key of the first item: the view
   *  keeps its place over it. */
  startKey?: string;
  /** When the user's scrolling takes the area to its end or away from it. */
  onEndChange?: (atEnd: boolean) => void;
  /** Keeps an element that takes the focus inside the area in view, scrolling the area alone and
   *  only as far as it needs: nothing moves when the element already shows, as when the client's
   *  navigation scrolled to it first. */
  followFocus?: boolean;
  /** The scrolling element. */
  elementRef?: RefObject<HTMLDivElement | null>;
  className?: string;
  /** The scrolling content. */
  children?: ReactNode;
}

interface Place {
  atEnd: boolean;
  fromEnd: number;
  startKey?: string;
}

const distanceToEnd = (el: HTMLElement) => el.scrollHeight - el.scrollTop - el.clientHeight;

function keepPlace(el: HTMLElement, at: Place, startKey: string | undefined) {
  if (at.atEnd) el.scrollTop = el.scrollHeight;
  else if (startKey !== at.startKey) el.scrollTop = el.scrollHeight - el.clientHeight - at.fromEnd;
}

function useEndAnchor(p: ShScrollAreaProps, area: RefObject<HTMLDivElement | null>) {
  const place = useRef<Place>({ atEnd: true, fromEnd: 0 });
  useLayoutEffect(() => {
    if (p.anchor === "end" && area.current) keepPlace(area.current, place.current, p.startKey);
    place.current.startKey = p.startKey;
  });
  return () => {
    if (!area.current) return;
    const was = place.current.atEnd;
    place.current.fromEnd = distanceToEnd(area.current);
    place.current.atEnd = place.current.fromEnd < 2;
    if (was !== place.current.atEnd) p.onEndChange?.(place.current.atEnd);
  };
}

// Room kept between a focused element and the area's edge, in CSS pixels.
const FOCUS_ROOM = 8;

/**
 * Scrolls `area` alone, by the least that shows `target` inside it with a little room: up when it
 * starts above the visible part, down when it ends below it, the start first when it does not fit.
 */
function keepInView(area: HTMLElement, target: Element) {
  const box = area.getBoundingClientRect();
  const it = target.getBoundingClientRect();
  const top = box.top + FOCUS_ROOM;
  const bottom = box.bottom - FOCUS_ROOM;
  if (it.top < top) area.scrollTop -= top - it.top;
  else if (it.bottom > bottom) area.scrollTop += Math.min(it.bottom - bottom, it.top - top);
}

/** Content that scrolls itself, at most `maxHeight` tall or as tall as its parent lets it be;
 *  never a focus stop. */
export function ShScrollArea(p: ShScrollAreaProps) {
  const own = useRef<HTMLDivElement>(null);
  const area = p.elementRef ?? own;
  const onScroll = useEndAnchor(p, area);
  const onFocus = p.followFocus
    ? (e: FocusEvent<HTMLDivElement>) => {
        if (area.current && e.target !== area.current) keepInView(area.current, e.target);
      }
    : undefined;
  return (
    <div
      ref={area}
      className={cx("sh-scroll-area", p.className)}
      style={p.maxHeight === undefined ? undefined : { maxHeight: `${p.maxHeight}px` }}
      role={p.label ? "region" : undefined}
      aria-label={p.label}
      onScroll={onScroll}
      onFocus={onFocus}
    >
      {p.children}
    </div>
  );
}

/** Props of {@link ShLetterRail}. */
export interface ShLetterRailProps {
  /** Every letter of the rail, in order. */
  letters: ReadonlyArray<string>;
  /** The letters that have items; the others are drawn faint and skipped. */
  available: ReadonlyArray<string>;
  /** The letter of the items in view. */
  current?: string;
  /** Called with the letter that was activated. */
  onJump: (letter: string) => void;
  /** Accessible name of the rail ("Jump to letter"). */
  label: string;
}

/** The letters of a long list in a vertical strip beside it; a letter jumps to its items. */
export function ShLetterRail(p: ShLetterRailProps) {
  const has = new Set(p.available);
  return (
    <ShFocusable className="sh-letter-rail" role="list" aria-label={p.label} flow="vertical">
      {p.letters.map((letter) =>
        has.has(letter) ? (
          <ShFocusable
            key={letter}
            as="button"
            className="sh-letter-rail__letter"
            aria-current={letter === p.current ? "true" : undefined}
            focusable
            onActivate={() => p.onJump(letter)}
          >
            {letter}
          </ShFocusable>
        ) : (
          <span
            key={letter}
            className="sh-letter-rail__letter"
            data-sh-empty="true"
            aria-hidden="true"
          >
            {letter}
          </span>
        ),
      )}
    </ShFocusable>
  );
}

/** Blocks side by side; the D-pad moves between them as they sit, across and down. */
export function ShBlockGrid(p: {
  /** The grid's {@link ShBlock}s, in reading order. */
  children?: ReactNode;
}) {
  return (
    <ShFocusable className="sh-block-grid" flow="grid">
      {p.children}
    </ShFocusable>
  );
}

/** One block of a grid; the D-pad goes through what it holds top to bottom, and to the block
 *  beside it as a whole. */
export function ShBlock(p: {
  /** How much of the grid's width the block takes; the whole width by default. */
  span?: "third" | "half" | "whole";
  /** What the block holds, top to bottom. */
  children?: ReactNode;
}) {
  return (
    <ShFocusable className="sh-block" data-sh-span={p.span ?? "whole"} flow="vertical">
      {p.children}
    </ShFocusable>
  );
}

/** Props of {@link ShListWindow}. */
export interface ShListWindowProps<T> {
  /** The whole list; only the first `size` (then more) are drawn. */
  items: ReadonlyArray<T>;
  /** Draws one item, given its place in the whole list. */
  render: (item: T, index: number) => ReactNode;
  /** How many it draws at first, and how many more per press of the button. */
  size: number;
  /** The button's text ("Show 50 more"). */
  moreLabel: ReactNode;
}

/** The first `size` items of a long list and a button that draws as many more, until all are. */
export function ShListWindow<T>(p: ShListWindowProps<T>) {
  const [count, setCount] = useState(p.size);
  const shown = p.items.slice(0, count);
  return (
    <>
      {shown.map((item, at) => p.render(item, at))}
      {count < p.items.length ? (
        <ShButton onActivate={() => setCount((n) => n + p.size)}>{p.moreLabel}</ShButton>
      ) : null}
    </>
  );
}
