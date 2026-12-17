import { useEffect, useLayoutEffect, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { PLACE, ROW, TARGET, identity, isMoved, noop, positionsOf, sameIds } from "./order";

// A hold: 300 ms without moving more than 8 px. Longer than a tap, shorter than a long press.
const HOLD_MS = 300;
const SLOP = 8;

export interface Drag {
  // The lifted row, by its index in `base`.
  readonly lifted: number;
  // The would-be order, as indexes in `base`.
  readonly order: readonly number[];
  // The ids when the press started.
  readonly base: readonly string[];
}

type Listener = readonly [string, (e: Event) => void, boolean | AddEventListenerOptions];

function listen(doc: Document, list: readonly Listener[]): () => void {
  for (const [type, fn, opts] of list) doc.addEventListener(type, fn, opts);
  return () => {
    for (const [type, fn, opts] of list) doc.removeEventListener(type, fn, opts);
  };
}

function stop(e: Event, all?: boolean): void {
  try {
    e.preventDefault();
    if (all) e.stopImmediatePropagation();
  } catch {
    // A host event may refuse the call.
  }
}

function rowsOf(container: Element): Element[] {
  return Array.from(container.querySelectorAll(`[${ROW}]`));
}

// Touch, or the mouse's primary button; never a pen.
function liftable(e: ReactPointerEvent<Element>): boolean {
  return e.pointerType === "touch" || (e.pointerType === "mouse" && e.button === 0);
}

// The index of the row a press on `target` would lift: on its drag area when it marks one, else
// anywhere on it; -1 for none.
function heldRow(container: Element, target: Element): number {
  const row = target.closest?.(`[${ROW}]`);
  if (!row) return -1;
  const area = target.closest(`[${TARGET}]`);
  if (row.querySelector(`[${TARGET}]`) && !(area && row.contains(area))) return -1;
  return rowsOf(container).indexOf(row);
}

// The order after a move to `at`, the pointer along the flow: the lifted row passes a neighbor
// once `at` passes that neighbor's middle where it lies in the would-be order. Rows lie end to end
// from the first, the container's even gap between them. Null when the place stays.
function place(container: Element, drag: Drag, at: number, across: boolean): number[] | null {
  const spans = rowsOf(container).map((r) => {
    const b = r.getBoundingClientRect();
    return across ? [b.left, b.width] : [b.top, b.height];
  });
  const n = spans.length;
  if (n !== drag.order.length) return null;
  const start = Math.min(...spans.map((s) => s[0]));
  const filled = spans.reduce((sum, s) => sum + s[1], 0);
  const end = Math.max(...spans.map((s) => s[0] + s[1]));
  const gap = n > 1 ? Math.max(0, (end - start - filled) / (n - 1)) : 0;
  const order = drag.order.slice();
  const middle = (pos: number) => {
    let edge = start;
    for (let k = 0; k < pos; k++) edge += spans[order[k]][1] + gap;
    return edge + spans[order[pos]][1] / 2;
  };
  const from = order.indexOf(drag.lifted);
  let pos = from;
  const swap = (to: number) => {
    [order[pos], order[to]] = [order[to], order[pos]];
    pos = to;
  };
  while (pos < n - 1 && at > middle(pos + 1)) swap(pos + 1);
  while (pos > 0 && at < middle(pos - 1)) swap(pos - 1);
  return pos === from ? null : order;
}

// The other list a lifted row is dropped on, by the place its marking names; none over its own.
function dropPlace(container: Element, x: number, y: number): string | undefined {
  const over = container.ownerDocument.elementFromPoint?.(x, y);
  const place = over?.closest(`[${PLACE}]`);
  return place && place !== container ? (place.getAttribute(PLACE) ?? undefined) : undefined;
}

function createHoldDrag(setDrag: (drag: Drag | null) => void) {
  let ids: readonly string[] = [];
  let onReorder: (ids: string[]) => void = noop;
  let onMoveTo: ((id: string, place: string) => void) | undefined;
  let enabled = false;
  let across = false;
  let alive = true;
  // Ends the press under way without a save, and the ids it started from.
  let endPress: (() => void) | null = null;
  let pressed: readonly string[] = [];
  let endAfter = noop;

  // Only a click the pointer makes before any new pointer press is the drag's own.
  function waitForClick(doc: Document): void {
    const off = listen(doc, [
      ["click", (e) => ((e as MouseEvent).detail > 0 && stop(e, true), endAfter()), true],
      ["pointerdown", () => endAfter(), true],
    ]);
    endAfter = () => {
      off();
      endAfter = noop;
    };
  }

  function start(e: ReactPointerEvent<Element>): void {
    if (!alive || !enabled || endPress || !liftable(e)) return;
    const container = e.currentTarget;
    const doc = container.ownerDocument;
    const win = doc.defaultView;
    const index = heldRow(container, e.target as Element);
    if (!win || index < 0) return;
    endAfter();
    const base = ids.slice();
    const { pointerId, clientX, clientY } = e;
    let drag: Drag | null = null;
    let last = { x: clientX, y: clientY };
    const mine = (ev: Event) => (ev as PointerEvent).pointerId === pointerId;
    const whileLifted = (ev: Event) => drag && stop(ev);
    const end = (released?: boolean) => {
      if (endPress !== end) return;
      endPress = null;
      win.clearTimeout(timer);
      off();
      if (!drag) return;
      setDrag(null);
      if (released) waitForClick(doc);
    };
    const move = (ev: PointerEvent) => {
      if (!ev.buttons) return end();
      if (!drag) {
        if (Math.hypot(ev.clientX - clientX, ev.clientY - clientY) > SLOP) end();
        return;
      }
      stop(ev);
      last = { x: ev.clientX, y: ev.clientY };
      const order = place(container, drag, across ? ev.clientX : ev.clientY, across);
      if (order) setDrag((drag = { ...drag, order }));
    };
    const release = () => {
      const done = drag;
      end(true);
      if (!done) return;
      const to = onMoveTo && dropPlace(container, last.x, last.y);
      if (to && onMoveTo) onMoveTo(base[done.lifted] as string, to);
      else if (isMoved(done.order)) onReorder(done.order.map((i) => base[i]));
    };
    const off = listen(doc, [
      ["pointermove", (ev) => mine(ev) && move(ev as PointerEvent), true],
      ["pointerup", (ev) => mine(ev) && release(), true],
      ["pointercancel", (ev) => mine(ev) && end(), true],
      // Keeps the finger's moves from scrolling the panel once the row is lifted.
      ["touchmove", whileLifted, { capture: true, passive: false }],
      ["contextmenu", whileLifted, false],
      ["selectstart", whileLifted, false],
      ["visibilitychange", () => doc.visibilityState === "hidden" && end(), false],
    ]);
    const lift = () => setDrag((drag = { lifted: index, order: identity(base.length), base }));
    const timer = win.setTimeout(lift, HOLD_MS);
    endPress = end;
    pressed = base;
  }

  return {
    start,
    sync(o: ShPointerReorderOptions): void {
      ids = o.ids;
      onReorder = o.onReorder;
      onMoveTo = o.onMoveTo;
      enabled = o.enabled !== false;
      across = o.flow === "horizontal";
      if (!enabled || !sameIds(pressed, ids)) endPress?.();
    },
    // Ends a press or a drag without saving.
    cancel: () => endPress?.(),
    attach(): () => void {
      alive = true;
      return () => {
        alive = false;
        endPress?.();
        endAfter();
      };
    },
  };
}

/** Options of {@link useShPointerReorder}. */
export interface ShPointerReorderOptions {
  /** The ids, in display order. */
  ids: ReadonlyArray<string>;
  /** Receives the full new order, once per release that changed it. */
  onReorder: (ids: string[]) => void;
  /** False turns the hold-drag off. */
  enabled?: boolean;
  /** A row dropped over another container marked with `data-sh-drop-place` is handed here with
   *  that place's name, and the order stays. */
  onMoveTo?: (id: string, place: string) => void;
  /** `horizontal` for rows side by side, first on the left; `vertical`, the default, for rows
   *  stacked from the top. */
  flow?: "vertical" | "horizontal";
}

/**
 * Touch and mouse hold-drag for a container whose rows carry `data-sh-reorder-row` with their id:
 * a 300 ms hold lifts a row, the drag shows the would-be order, and the release saves once when it
 * changed. The caller puts `onPointerDown` on the container, each row's position as its CSS
 * `order`, and `data-sh-lifted="true"` on the lifted row.
 */
export function useShPointerReorder(o: ShPointerReorderOptions) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const [control] = useState(() => createHoldDrag(setDrag));
  const enabled = o.enabled !== false;
  useLayoutEffect(() => control.sync(o));
  useEffect(() => control.attach(), [control]);
  const live = drag && sameIds(drag.base, o.ids) ? drag : null;
  const positions = live && positionsOf(live.order);
  return {
    /** Put on the container. */
    onPointerDown: enabled ? control.start : undefined,
    /** The lifted row's id, during a drag. */
    lifted: live ? live.base[live.lifted] : null,
    /** A row's would-be position, during a drag. */
    positionOf: (id: string) => positions?.[o.ids.indexOf(id)],
    /** Ends a press or a drag without saving. */
    cancel: control.cancel,
  };
}
