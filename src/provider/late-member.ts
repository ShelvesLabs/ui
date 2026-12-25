import { createContext, useContext, useId, useLayoutEffect, useState } from "react";
import { RootElement } from "./kept-focus";

/** Set while a member waits for the library's piece to be let go: the piece's stops carry it. */
export const HeldPiece = /* @__PURE__ */ createContext<string | undefined>(undefined);

// The members that draw the caller's content, which would be mounted again and lose its state: a
// piece on screen keeps its form until it is mounted anew.
const HOLDS_CONTENT = /ControlGroup|LabeledRow/;
const IN_USE = ":is(.sh-focus,.gpfocus,:focus-within,:active,[aria-expanded=true])";

// Calls `free` once the piece holds no focus, press, drag or open list: at once, or after the event
// that ends the last of them, when a click it brings has run too.
function whenFree(root: HTMLElement, id: string, free: () => void) {
  // A press can end outside the root.
  const doc = root.ownerDocument;
  let look: ReturnType<typeof setTimeout>;
  const ask = () => root.querySelector(`[data-sh-held="${id}"]${IN_USE}`) || free();
  const ended = () => {
    clearTimeout(look);
    look = setTimeout(ask);
  };
  const events = new AbortController();
  for (const name of ["focusout", "pointerup", "pointercancel"])
    doc.addEventListener(name, ended, { signal: events.signal });
  ask();
  return () => {
    clearTimeout(look);
    events.abort();
  };
}

/**
 * The member a piece draws. One the port gets while the piece is on screen waits until the user lets
 * the piece go; meanwhile `held` marks the piece's stops.
 */
export function useLateMember<T>(path: string, member: T | undefined) {
  const root = useContext(RootElement)?.current;
  const id = useId();
  const [taken, setTaken] = useState(member !== undefined);
  if (!member && taken) setTaken(false);
  const held = member && !taken && !HOLDS_CONTENT.test(path) ? id : undefined;
  useLayoutEffect(() => {
    if (held && root) return whenFree(root, held, () => setTaken(true));
  });
  return { member: taken ? member : undefined, held };
}
