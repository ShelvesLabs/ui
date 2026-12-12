import { focusElement } from "../focus";
import type { ShPress, ShPressButton } from "../focus";
import type { HostUiPort } from "../host-port";
import { TARGET, identity, isMoved, noop, sameIds } from "./order";

export interface Grab {
  // The grabbed row, by its index in `base`.
  readonly from: number;
  // The would-be order, as indexes in `base`.
  readonly perm: readonly number[];
  // The ids when the row was grabbed.
  readonly base: readonly string[];
}

// The button that grabs: A, Y or X.
export type GrabMode = "a" | "y" | "x";

// The grab button of each mode besides A, which has callbacks of its own.
const GRAB_BUTTON: Partial<Record<GrabMode, ShPressButton>> = { y: "OPTIONS", x: "SECONDARY" };

export interface GrabInputs {
  ids: readonly string[];
  keys: readonly string[];
  onReorder: (ids: string[]) => void;
  mode: GrabMode;
  // Runs the row action of the item at an index; without one, A opens the row menu.
  rowAction?: (index: number) => void;
  // Opens the row menu of the item at an index; `grab` picks that row up.
  rowMenu?: (index: number, grab: () => void) => void;
  // Whether the host's focusable is in use (else the keyboard fallback).
  host: boolean;
  ui: HostUiPort;
  // Ends a touch or mouse drag, when a grab starts.
  onGrab: () => void;
}

const DELTAS: Partial<Record<ShPressButton, number>> = {
  DIR_UP: -1,
  DIR_DOWN: 1,
  DIR_LEFT: 0,
  DIR_RIGHT: 0,
};

type Repeatable = { detail?: { is_repeat?: boolean; event?: unknown } };

// The event a press carries underneath, which the activation of the same press shares.
function eventOf(evt: unknown): object | undefined {
  const under = (evt as Repeatable | undefined)?.detail?.event;
  const key = under ?? evt;
  return typeof key === "object" && key !== null ? key : undefined;
}

function scrollNearest(row: Element): void {
  try {
    row.scrollIntoView?.({ block: "nearest" });
  } catch {
    // A detached element.
  }
}

// The grab state of one list. Handlers read and write it here at once, so presses that arrive
// faster than the list renders act on the latest state; React state mirrors it for rendering.
export function createGrabControl(setGrab: (grab: Grab | null) => void) {
  let grab: Grab | null = null;
  let input: GrabInputs = {
    ids: [],
    keys: [],
    onReorder: noop,
    mode: "a",
    host: false,
    ui: {},
    onGrab: noop,
  };
  let alive = true;
  let doc: Document | null = null;
  let frame: { win: Window; id: number } | null = null;
  // A saved order the caller has not applied yet, and the row to focus when it arrives.
  let landing: { base: readonly string[]; order: string[]; key: string } | null = null;
  let unlisten: (() => void) | null = null;
  const rows = new Map<string, Element>();
  // Activations that belong to a press already handled: the A that dropped, a held A.
  const handled = new WeakSet<object>();

  const holds = (index: number) => alive && grab !== null && grab.from === index;

  function cancelFrame(): void {
    if (!frame) return;
    const { win, id } = frame;
    frame = null;
    try {
      win.cancelAnimationFrame(id);
    } catch {
      // The window may be gone.
    }
  }

  // One frame after the press: focus back on the row's target, then the row into view.
  function schedule(key: string): void {
    cancelFrame();
    const win = doc?.defaultView;
    if (!win || typeof win.requestAnimationFrame !== "function") return;
    try {
      const id = win.requestAnimationFrame(() => {
        frame = null;
        const row = rows.get(key);
        const target = row?.querySelector(`[${TARGET}]`);
        if (!alive || !row || !target) return;
        focusElement(input.ui, target);
        scrollNearest(row);
      });
      frame = { win, id };
    } catch {
      frame = null;
    }
  }

  // A touch or mouse press anywhere in the document ends the grab.
  const onPointer = () => end();

  function commit(next: Grab | null): void {
    grab = next;
    setGrab(next);
    if (next && !unlisten && doc) {
      const d = doc;
      d.addEventListener("pointerdown", onPointer, true);
      unlisten = () => d.removeEventListener("pointerdown", onPointer, true);
    } else if (!next && unlisten) {
      unlisten();
      unlisten = null;
    }
  }

  function begin(index: number): void {
    if (index >= input.ids.length) return;
    cancelFrame();
    landing = null;
    input.onGrab();
    commit({ from: index, perm: identity(input.ids.length), base: input.ids.slice() });
  }

  function drop(): void {
    const done = grab;
    if (!done) return;
    const key = input.keys[done.from];
    commit(null);
    schedule(key);
    if (!isMoved(done.perm)) return;
    const order = done.perm.map((i) => done.base[i]);
    landing = { base: done.base, order, key };
    input.onReorder(order);
  }

  function cancel(): void {
    const done = grab;
    if (!done) return;
    commit(null);
    schedule(input.keys[done.from]);
  }

  function move(delta: number): void {
    const current = grab;
    if (!current) return;
    const at = current.perm.indexOf(current.from);
    const to = at + delta;
    if (delta !== 0 && to >= 0 && to < current.perm.length) {
      const perm = current.perm.filter((index) => index !== current.from);
      perm.splice(to, 0, current.from);
      commit({ ...current, perm });
    }
    schedule(input.keys[current.from]);
  }

  // Ends the grab without a save, a focus request or a scroll.
  function end(): void {
    landing = null;
    cancelFrame();
    if (grab) commit(null);
  }

  // A on a target in the Y and X modes: the row action, else the row menu.
  function act(index: number): void {
    if (input.rowAction) input.rowAction(index);
    else openMenu(index);
  }

  const acts = () => input.rowAction !== undefined || input.rowMenu !== undefined;

  // A from the keyboard fallback: Enter or Space.
  function keyA(index: number, press: ShPress): boolean {
    if (input.mode === "a") {
      if (!press.repeat) ok(index, press);
      return true;
    }
    if (!acts()) return false;
    if (!press.repeat) act(index);
    return true;
  }

  // The row action of one press, from whichever of the A callback and the activation brings it
  // first: a target with an A callback may not get the activation for A at all.
  function rowActionOnce(index: number, evt: unknown): void {
    const key = eventOf(evt);
    if (key) {
      if (handled.has(key)) return;
      handled.add(key);
    }
    act(index);
  }

  // The A callback: grabs and drops in the A mode; in the others drops, or runs the row action.
  function ok(index: number, press: ShPress): void {
    if (!alive || press.repeat) return;
    if (holds(index)) {
      const key = eventOf(press.event);
      if (key) handled.add(key);
      drop();
    } else if (input.mode === "a") begin(index);
    else rowActionOnce(index, press.event);
  }

  // A held A through the host: Steam may deliver the activation again, and it belongs to the repeat.
  function hostA(press: ShPress): false {
    const key = press.repeat && input.mode !== "a" ? eventOf(press.event) : undefined;
    if (key) handled.add(key);
    return false;
  }

  // Y grabs and drops; X only grabs, and does nothing on the row it holds.
  function grabButton(index: number, repeat: boolean): boolean {
    if (repeat) return false;
    if (!holds(index)) begin(index);
    else if (input.mode === "y") drop();
    return true;
  }

  // The row menu's grab works as the grab button, then takes focus back from the menu.
  function openMenu(index: number): void {
    const key = input.keys[index];
    input.rowMenu?.(index, () => {
      const at = input.keys.indexOf(key);
      if (!alive || at < 0) return;
      begin(at);
      schedule(key);
    });
  }

  // B and the D-pad on the grabbed row.
  function onHeld(button: ShPressButton, repeat: boolean): boolean {
    if (button === "CANCEL") {
      if (!repeat) cancel();
      return !repeat;
    }
    const delta = DELTAS[button];
    if (delta === undefined) return false;
    move(delta);
    return true;
  }

  // The generic press through the host, or a key in the fallback; true consumes it.
  function onPress(index: number, press: ShPress): boolean {
    if (!alive) return false;
    const { button, repeat } = press;
    if (button === "OK") return input.host ? hostA(press) : keyA(index, press);
    if (!input.host) return holds(index) && onHeld(button, repeat);
    if (button === GRAB_BUTTON[input.mode]) return grabButton(index, repeat);
    if (holds(index)) return onHeld(button, repeat);
    if (button !== "START" || repeat || !input.rowMenu) return false;
    openMenu(index);
    return true;
  }

  return {
    ok,
    onPress,
    // The B callback, set only on the grabbed row.
    onCancel(index: number, evt: unknown): void {
      if (!holds(index) || (evt as Repeatable | undefined)?.detail?.is_repeat) return;
      cancel();
    },
    // The direction callback: consumed on the grabbed row; the generic press moves it.
    onDirection: (index: number) => holds(index),
    // The activation in the Y and X modes (a tap, a click, or A where the client sends it): the
    // row action, once per press.
    onActivate(index: number, evt: unknown): void {
      if (!alive || holds(index)) return;
      rowActionOnce(index, evt);
    },
    end,
    register(key: string, el: Element | null): void {
      if (el) rows.set(key, el);
      else rows.delete(key);
    },
    sync(next: GrabInputs, root: Element | null): void {
      input = next;
      doc = root?.ownerDocument ?? null;
      if (grab && !sameIds(grab.base, next.ids)) end();
      if (!landing) return;
      // Focus moves with a row the saved order moves: take it back when that order arrives.
      if (sameIds(landing.order, next.ids)) {
        const { key } = landing;
        landing = null;
        schedule(key);
      } else if (!sameIds(landing.base, next.ids)) landing = null;
    },
    attach(): () => void {
      alive = true;
      return () => {
        alive = false;
        landing = null;
        cancelFrame();
        unlisten?.();
        unlisten = null;
        grab = null;
      };
    },
  };
}

export type GrabControl = ReturnType<typeof createGrabControl>;
