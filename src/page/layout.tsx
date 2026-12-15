import { useState } from "react";
import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShButton } from "../controls";

/** Props of {@link ShScrollArea}. */
export interface ShScrollAreaProps {
  /** The most it grows to, in px; past it the area scrolls. */
  maxHeight: number;
  /** Names the area as a region. */
  label?: string;
  /** The scrolling content. */
  children?: ReactNode;
}

/** Content at most `maxHeight` tall that scrolls itself; never a focus stop. */
export function ShScrollArea(p: ShScrollAreaProps) {
  return (
    <div
      className="sh-scroll-area"
      style={{ maxHeight: `${p.maxHeight}px` }}
      role={p.label ? "region" : undefined}
      aria-label={p.label}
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
