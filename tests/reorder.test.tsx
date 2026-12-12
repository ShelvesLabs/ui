import { act } from "react";
import type { HostUiPort } from "../src";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { key, recordListeners } from "./helpers";
import {
  A,
  B,
  DOWN,
  LEFT,
  MENU,
  OTHERS,
  RIGHT,
  UP,
  X,
  Y,
  absorbed,
  deliver,
  embeddedPage,
  frames,
  globalReads,
  hostPort,
  items,
  mount,
  press,
  scrolls,
  unmountAll,
  untouched,
} from "./reorder-helpers";
import type { Item } from "./reorder-helpers";

let frame: ReturnType<typeof frames>;
beforeEach(() => {
  frame = frames();
});
afterEach(() => {
  unmountAll();
  frame.restore();
});

type Inputs = Record<string, unknown>;
const footer = (el: HTMLElement, inputs: Inputs) => {
  const map = (inputs.actionDescriptionMap ?? {}) as Record<number, string>;
  return {
    a: el.getAttribute("data-ok-text"),
    b: el.getAttribute("data-cancel-text"),
    x: el.getAttribute("data-x-text"),
    y: el.getAttribute("data-y-text"),
    menu: el.getAttribute("data-menu-text"),
    up: map[UP] ?? null,
    down: map[DOWN] ?? null,
  };
};

// A list with the host doubles; `t(id)` gives a target's latest inputs.
function hosted(ids: string[], props: Record<string, unknown> = {}, extra: HostUiPort = {}) {
  const host = hostPort(extra);
  const h = mount({ items: items(...ids), ...props }, { ui: host.ui });
  const t = (id: string) => host.inputs(h.target(id));
  const send = (id: string, name: string, ...args: unknown[]) => deliver(t(id), name, ...args);
  return { ...h, t, send, inputs: host.inputs };
}

describe("Reorder list", () => {
  it("draws one row per item, in order, as a named list of row parts", () => {
    const h = hosted(["a", "b", "c"], { label: "Notebooks" });
    expect(h.order()).toEqual(["a", "b", "c"]);
    expect(h.root.tagName).toBe("UL");
    expect(h.root.getAttribute("aria-label")).toBe("Notebooks");
    expect(h.root.style.display).toBe("flex");
    expect(h.root.style.flexDirection).toBe("column");
    const row = h.row("a");
    expect(row.tagName).toBe("LI");
    expect(h.target("a").querySelector(".sh-row__label")?.textContent).toBe("Note a");
    expect(row.querySelector(".sh-row__after button")?.textContent).toBe("Open a");
    expect(h.target("a").nextElementSibling?.className).toBe("sh-row__after");
    expect(h.t("a").onActivate).toBeTypeOf("function");
    const group = h.inputs(row.querySelector(".sh-row"));
    expect(group.onActivate).toBeUndefined();
    expect(h.grabbed()).toEqual([]);
    expect(h.positions()).toEqual([null, null, null]);
    for (const id of ["a", "b", "c"]) expect(footer(h.target(id), h.t(id)).up).toBeNull();
    h.rerender({ label: undefined });
    expect(h.root.hasAttribute("aria-label")).toBe(false);
  });

  it("leaves B, the D-pad, the activation and a click alone while idle", () => {
    const listeners = recordListeners();
    try {
      const h = hosted(["a", "b"]);
      for (const button of [B, UP, DOWN, LEFT, RIGHT]) {
        const generic = press(button);
        expect(h.send("a", "onButtonDown", generic)).toBe(false);
        expect(untouched(generic)).toBe(true);
        if (button === B) continue;
        const dir = press(button);
        expect(h.send("a", "onGamepadDirection", dir)).toBe(false);
        expect(untouched(dir)).toBe(true);
      }
      expect(h.t("a").onCancelButton).toBeUndefined();
      h.send("a", "onActivate");
      act(() => h.target("a").click());
      expect(h.grabbed()).toEqual([]);
      expect(h.positions()).toEqual([null, null]);
      expect(listeners.added).toEqual([]);
      expect(frame.request).not.toHaveBeenCalled();
    } finally {
      listeners.restore();
    }
  });

  it("grabs on A: marker, grab footer texts, visual positions, no save", () => {
    const onReorder = vi.fn();
    const h = hosted(["a", "b", "c"], { onReorder });
    h.send("a", "onOKButton", press(A));
    expect(h.grabbed()).toEqual(["a"]);
    expect(footer(h.target("a"), h.t("a"))).toEqual({
      a: "Drop",
      b: "Cancel",
      x: null,
      y: null,
      menu: null,
      up: "Up",
      down: "Down",
    });
    expect(footer(h.target("b"), h.t("b")).up).toBeNull();
    expect(h.root.textContent).not.toMatch(/Grab|Drop|Cancel|Up|Down/);
    expect(h.positions()).toEqual(["0", "1", "2"]);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("moves by visual position only and saves once on the drop", () => {
    const onReorder = vi.fn();
    const h = hosted(["a", "b", "c", "d"], { onReorder });
    h.send("a", "onOKButton", press(A));
    expect(h.send("a", "onButtonDown", press(DOWN))).toBe(true);
    h.send("a", "onButtonDown", press(DOWN));
    expect(h.visual()).toEqual(["b", "c", "a", "d"]);
    expect(h.order()).toEqual(["a", "b", "c", "d"]);
    expect(onReorder).not.toHaveBeenCalled();
    h.send("a", "onOKButton", press(A));
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(["b", "c", "a", "d"]);
    expect(h.grabbed()).toEqual([]);
    expect(h.positions()).toEqual([null, null, null, null]);
    const f = footer(h.target("a"), h.t("a"));
    expect([f.a, f.up, f.down]).toEqual(["Grab", null, null]);
  });

  it("acts on the latest state when presses outrun the renders", () => {
    const onReorder = vi.fn();
    const h = hosted(["a", "b", "c", "d"], { onReorder });
    h.send("a", "onOKButton", press(A));
    const down = h.t("a").onButtonDown as (p: unknown) => boolean;
    act(() => {
      down(press(DOWN));
      down(press(DOWN));
    });
    expect(h.visual()).toEqual(["b", "c", "a", "d"]);
    expect(frame.waiting()).toBe(1);
    h.send("a", "onOKButton", press(A));
    expect(onReorder).toHaveBeenCalledWith(["b", "c", "a", "d"]);
  });

  it("saves nothing when the row ends where it started", () => {
    const onReorder = vi.fn();
    const h = hosted(["a", "b", "c"], { onReorder });
    h.send("b", "onOKButton", press(A));
    h.send("b", "onOKButton", press(A));
    h.send("b", "onOKButton", press(A));
    h.send("b", "onButtonDown", press(DOWN));
    h.send("b", "onButtonDown", press(UP));
    h.send("b", "onOKButton", press(A));
    expect(onReorder).not.toHaveBeenCalled();
    expect(h.grabbed()).toEqual([]);
  });

  it("changes nothing at the ends, and focuses the row after each press", () => {
    const onReorder = vi.fn();
    const focus = vi.fn(() => true);
    const h = hosted(["a", "b", "c"], { onReorder }, { focus: { moveTo: focus } });
    for (const [id, button] of [
      ["a", UP],
      ["c", DOWN],
    ] as const) {
      h.send(id, "onOKButton", press(A));
      expect(h.send(id, "onButtonDown", press(button))).toBe(true);
      expect(h.visual()).toEqual(["a", "b", "c"]);
      focus.mockClear();
      frame.run();
      expect(focus).toHaveBeenCalledTimes(1);
      expect(focus).toHaveBeenCalledWith(h.target(id));
      h.send(id, "onOKButton", press(A));
    }
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("ends the grab before a throwing save, and lets the error through", () => {
    const onReorder = vi.fn(() => {
      throw new Error("disk full");
    });
    const h = hosted(["a", "b"], { onReorder });
    h.send("a", "onOKButton", press(A));
    h.send("a", "onButtonDown", press(DOWN));
    expect(() => h.send("a", "onOKButton", press(A))).toThrow("disk full");
    // The throw leaves React's test helper before it renders; the next render shows the state.
    act(() => undefined);
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(h.grabbed()).toEqual([]);
    expect(h.positions()).toEqual([null, null]);
  });

  it("cancels on B through the generic callback, once", () => {
    const onReorder = vi.fn();
    const h = hosted(["a", "b", "c"], { onReorder });
    h.send("a", "onOKButton", press(A));
    h.send("a", "onButtonDown", press(DOWN));
    const held = h.t("a").onCancelButton as (p: unknown) => void;
    expect(held).toBeTypeOf("function");
    const first = press(B);
    expect(h.send("a", "onButtonDown", first)).toBe(true);
    expect(absorbed(first)).toBe(true);
    expect(onReorder).not.toHaveBeenCalled();
    expect(h.positions()).toEqual([null, null, null]);
    expect(h.grabbed()).toEqual([]);
    expect(h.t("a").onCancelButton).toBeUndefined();
    expect(footer(h.target("a"), h.t("a")).b).toBeNull();
    frame.request.mockClear();
    const second = press(B);
    act(() => held(second));
    expect(untouched(second)).toBe(true);
    expect(frame.request).not.toHaveBeenCalled();
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("cancels on B through the B callback", () => {
    const onReorder = vi.fn();
    const h = hosted(["a", "b", "c"], { onReorder });
    h.send("b", "onOKButton", press(A));
    h.send("b", "onButtonDown", press(UP));
    h.send("b", "onCancelButton", press(B));
    expect(h.grabbed()).toEqual([]);
    expect(h.positions()).toEqual([null, null, null]);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("consumes left and right on the grabbed row without moving it", () => {
    const h = hosted(["a", "b", "c"]);
    h.send("b", "onOKButton", press(A));
    for (const button of [LEFT, RIGHT]) {
      for (const name of ["onButtonDown", "onGamepadDirection"]) {
        const p = press(button);
        expect(h.send("b", name, p)).toBe(true);
        expect(absorbed(p)).toBe(true);
      }
    }
    const down = press(DOWN);
    expect(h.send("b", "onGamepadDirection", down)).toBe(true);
    expect(absorbed(down)).toBe(true);
    expect(h.visual()).toEqual(["a", "b", "c"]);
    expect(h.grabbed()).toEqual(["b"]);
  });

  it("leaves every other button to Steam during a grab", () => {
    const h = hosted(["a", "b"]);
    h.send("a", "onOKButton", press(A));
    for (const button of [A, X, Y, ...OTHERS]) {
      const p = press(button);
      expect(h.send("a", "onButtonDown", p)).toBe(false);
      expect(untouched(p)).toBe(true);
    }
    expect(h.grabbed()).toEqual(["a"]);
  });

  it("ignores repeated A and B, and counts repeated D-pad presses", () => {
    const onReorder = vi.fn();
    const h = hosted(["a", "b", "c"], { onReorder });
    h.send("a", "onOKButton", press(A, true));
    expect(h.grabbed()).toEqual([]);
    h.send("a", "onOKButton", press(A));
    h.send("a", "onOKButton", press(A, true));
    expect(h.grabbed()).toEqual(["a"]);
    const generic = press(B, true);
    expect(h.send("a", "onButtonDown", generic)).toBe(false);
    expect(untouched(generic)).toBe(true);
    const callback = press(B, true);
    h.send("a", "onCancelButton", callback);
    expect(untouched(callback)).toBe(true);
    expect(h.grabbed()).toEqual(["a"]);
    expect(h.send("a", "onButtonDown", press(DOWN, true))).toBe(true);
    expect(h.visual()).toEqual(["b", "a", "c"]);
    h.send("a", "onOKButton", press(A, false));
    expect(onReorder).toHaveBeenCalledWith(["b", "a", "c"]);
  });

  it("requests focus through the host one frame after a press, then scrolls", () => {
    const scroll = scrolls();
    try {
      const focus = vi.fn(() => true);
      const h = hosted(["a", "b"], {}, { focus: { moveTo: focus } });
      const own = vi.spyOn(h.target("a"), "focus");
      h.send("a", "onOKButton", press(A));
      expect(frame.request).not.toHaveBeenCalled();
      h.send("a", "onButtonDown", press(DOWN));
      expect(focus).not.toHaveBeenCalled();
      expect(frame.waiting()).toBe(1);
      frame.run();
      expect(focus).toHaveBeenCalledTimes(1);
      expect(focus).toHaveBeenCalledWith(h.target("a"));
      expect(own).not.toHaveBeenCalled();
      expect(scroll.calls).toEqual([[h.row("a"), { block: "nearest" }]]);
    } finally {
      scroll.restore();
    }
  });

  it("uses the target's own focus without a request, or when it throws", () => {
    for (const extra of [
      {},
      {
        focus: {
          moveTo: () => {
            throw new Error("no");
          },
        },
      },
    ]) {
      const h = hosted(["a", "b"], {}, extra);
      const own = vi.spyOn(h.target("a"), "focus");
      h.send("a", "onOKButton", press(A));
      h.send("a", "onButtonDown", press(DOWN));
      expect(() => frame.run()).not.toThrow();
      expect(own).toHaveBeenCalledTimes(1);
      h.unmount();
    }
  });

  it("focuses the dropped row again when the saved order arrives at once", () => {
    const focus = vi.fn(() => true);
    const saves: string[][] = [];
    let h: ReturnType<typeof hosted> | undefined;
    const onReorder = (ids: string[]) => {
      saves.push(ids);
      h?.rerender({ items: items(...ids) });
    };
    h = hosted(["a", "b", "c"], { onReorder }, { focus: { moveTo: focus } });
    const before = h.target("a");
    h.send("a", "onOKButton", press(A));
    h.send("a", "onButtonDown", press(DOWN));
    frame.run();
    focus.mockClear();
    h.send("a", "onOKButton", press(A));
    expect(saves).toEqual([["b", "a", "c"]]);
    expect(h.order()).toEqual(["b", "a", "c"]);
    expect(h.positions()).toEqual([null, null, null]);
    expect(h.grabbed()).toEqual([]);
    expect(frame.waiting()).toBe(1);
    frame.run();
    expect(focus.mock.calls).toEqual([[before]]);
    expect(h.target("a")).toBe(before);
    h.send("a", "onOKButton", press(A));
    h.send("a", "onButtonDown", press(UP));
    h.send("a", "onOKButton", press(A));
    expect(saves[1]).toEqual(["a", "b", "c"]);
    expect(h.order()).toEqual(["a", "b", "c"]);
  });

  it("focuses the dropped row again when the order arrives a render later", () => {
    const focus = vi.fn(() => true);
    const h = hosted(["a", "b", "c"], {}, { focus: { moveTo: focus } });
    const before = h.target("a");
    h.send("a", "onOKButton", press(A));
    h.send("a", "onButtonDown", press(DOWN));
    h.send("a", "onOKButton", press(A));
    frame.run();
    focus.mockClear();
    h.rerender({ items: items("b", "a", "c") });
    expect(h.order()).toEqual(["b", "a", "c"]);
    expect(frame.waiting()).toBe(1);
    frame.run();
    expect(focus.mock.calls).toEqual([[before]]);
  });

  it("makes no focus request when another order arrives instead", () => {
    const focus = vi.fn(() => true);
    const h = hosted(["a", "b", "c"], {}, { focus: { moveTo: focus } });
    h.send("a", "onOKButton", press(A));
    h.send("a", "onButtonDown", press(DOWN));
    h.send("a", "onOKButton", press(A));
    frame.run();
    focus.mockClear();
    h.rerender({ items: items("c", "a", "b") });
    expect(frame.waiting()).toBe(0);
    expect(focus).not.toHaveBeenCalled();
  });

  it("keeps the grab when only the labels change", () => {
    const onReorder = vi.fn();
    const h = hosted(["a", "b", "c"], { onReorder });
    h.send("a", "onOKButton", press(A));
    h.send("a", "onButtonDown", press(DOWN));
    h.rerender({ items: items("a", "b", "c").map((i) => ({ ...i, label: `Renamed ${i.id}` })) });
    expect(h.grabbed()).toEqual(["a"]);
    expect(h.target("a").textContent).toBe("Renamed a");
    expect(h.visual()).toEqual(["b", "a", "c"]);
    h.rerender({ renderLabel: (i: Item) => `New ${i.id}` });
    expect(["a", "b", "c"].map((id) => h.target(id).textContent)).toEqual([
      "New a",
      "New b",
      "New c",
    ]);
    expect(h.grabbed()).toEqual(["a"]);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("ends the grab when the items come in another order", () => {
    const focus = vi.fn(() => true);
    const onReorder = vi.fn();
    const h = hosted(["a", "b", "c"], { onReorder }, { focus: { moveTo: focus } });
    h.send("a", "onOKButton", press(A));
    h.send("a", "onButtonDown", press(DOWN));
    expect(frame.waiting()).toBe(1);
    h.rerender({ items: items("b", "a", "c") });
    expect(h.grabbed()).toEqual([]);
    expect(h.order()).toEqual(["b", "a", "c"]);
    expect(h.positions()).toEqual([null, null, null]);
    expect(frame.waiting()).toBe(0);
    h.rerender({ items: items("a", "b", "c") });
    expect(h.grabbed()).toEqual([]);
    frame.run();
    expect(focus).not.toHaveBeenCalled();
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("leaves other rows idle during a grab, until their grab button", () => {
    const onReorder = vi.fn();
    const h = hosted(["a", "b", "c"], { onReorder });
    h.send("a", "onOKButton", press(A));
    h.send("a", "onButtonDown", press(DOWN));
    const f = footer(h.target("c"), h.t("c"));
    expect([f.a, f.b, f.up]).toEqual(["Grab", null, null]);
    expect(h.t("c").onCancelButton).toBeUndefined();
    for (const button of [B, UP, DOWN, LEFT, RIGHT]) {
      const generic = press(button);
      expect(h.send("c", "onButtonDown", generic)).toBe(false);
      expect(untouched(generic)).toBe(true);
      const dir = press(button);
      expect(h.send("c", "onGamepadDirection", dir)).toBe(false);
      expect(untouched(dir)).toBe(true);
    }
    expect(h.visual()).toEqual(["b", "a", "c"]);
    h.send("c", "onOKButton", press(A));
    expect(onReorder).not.toHaveBeenCalled();
    expect(h.positions()).toEqual(["0", "1", "2"]);
    expect(h.grabbed()).toEqual(["c"]);
    expect(frame.waiting()).toBe(0);
  });

  it("cleans up on unmounting, and a late press does nothing", () => {
    const onReorder = vi.fn();
    const h = hosted(["a", "b"], { onReorder });
    h.send("a", "onOKButton", press(A));
    h.send("a", "onButtonDown", press(DOWN));
    const late = h.t("a").onOKButton as (p: unknown) => void;
    const remove = vi.spyOn(document, "removeEventListener");
    h.unmount();
    expect(frame.cancel).toHaveBeenCalled();
    expect(frame.waiting()).toBe(0);
    expect(remove).toHaveBeenCalledWith("pointerdown", expect.any(Function), true);
    remove.mockRestore();
    expect(() => late(press(A))).not.toThrow();
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("renders only the two swapped rows on a move, none on left", () => {
    const calls: string[] = [];
    const h = hosted(["a", "b", "c", "d"], {
      renderLabel: (i: Item) => (calls.push(`label ${i.id}`), i.label),
      renderActions: (i: Item) => (calls.push(`actions ${i.id}`), null),
    });
    h.send("a", "onOKButton", press(A));
    calls.length = 0;
    h.send("a", "onButtonDown", press(DOWN));
    expect(calls.sort()).toEqual(["actions a", "actions b", "label a", "label b"]);
    calls.length = 0;
    h.send("b", "onButtonDown", press(LEFT));
    h.send("a", "onButtonDown", press(LEFT));
    expect(calls).toEqual([]);
  });

  it("takes the latest of two quick presses and cancels the earlier frame", () => {
    const focus = vi.fn(() => true);
    const h = hosted(["a", "b", "c"], {}, { focus: { moveTo: focus } });
    h.send("c", "onOKButton", press(A));
    h.send("c", "onButtonDown", press(UP));
    h.send("c", "onButtonDown", press(UP));
    expect(h.visual()).toEqual(["c", "a", "b"]);
    expect(frame.waiting()).toBe(1);
    expect(frame.cancel).toHaveBeenCalledTimes(1);
    frame.run();
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it("makes no focus request for an earlier drop once a new grab starts or the list unmounts", () => {
    for (const later of ["grab", "unmount"]) {
      const focus = vi.fn(() => true);
      const h = hosted(["a", "b", "c"], {}, { focus: { moveTo: focus } });
      h.send("a", "onOKButton", press(A));
      h.send("a", "onButtonDown", press(DOWN));
      h.send("a", "onOKButton", press(A));
      frame.run();
      focus.mockClear();
      if (later === "grab") h.send("c", "onOKButton", press(A));
      else h.unmount();
      if (later === "grab") h.rerender({ items: items("b", "a", "c") });
      frame.run();
      expect(focus, later).not.toHaveBeenCalled();
      h.unmount();
    }
  });

  it("ends the grab as items go away, leaving an empty root with nothing waiting", () => {
    const onReorder = vi.fn();
    const listeners = recordListeners();
    try {
      const h = hosted(["a", "b", "c"], { onReorder });
      h.send("a", "onOKButton", press(A));
      h.rerender({ items: items("a", "b") });
      expect(h.grabbed()).toEqual([]);
      h.send("b", "onOKButton", press(A));
      h.rerender({ items: items("a") });
      expect(h.grabbed()).toEqual([]);
      h.send("a", "onOKButton", press(A));
      h.rerender({ items: [] });
      expect(h.root.children).toHaveLength(0);
      expect(frame.waiting()).toBe(0);
      listeners.added.length = 0;
      expect(onReorder).not.toHaveBeenCalled();
      expect(listeners.added).toEqual([]);
    } finally {
      listeners.restore();
    }
  });

  it("moves the grab to another row's target, and keeps two lists apart", () => {
    const onA = vi.fn();
    const onB = vi.fn();
    const first = hosted(["a1", "a2"], { onReorder: onA });
    const second = hosted(["b1", "b2"], { onReorder: onB });
    first.send("a1", "onOKButton", press(A));
    second.send("b2", "onOKButton", press(A));
    expect(first.grabbed()).toEqual(["a1"]);
    expect(second.grabbed()).toEqual(["b2"]);
    second.send("b2", "onCancelButton", press(B));
    expect(first.grabbed()).toEqual(["a1"]);
    first.send("a1", "onButtonDown", press(DOWN));
    first.send("a2", "onOKButton", press(A));
    expect(first.grabbed()).toEqual(["a2"]);
    expect(onA).not.toHaveBeenCalled();
    expect(onB).not.toHaveBeenCalled();
  });

  it("calls only the latest save callback, and ignores a saved order the caller drops", () => {
    const stale = vi.fn();
    const latest = vi.fn();
    const h = hosted(["a", "b", "c"], { onReorder: stale });
    h.send("a", "onOKButton", press(A));
    h.send("a", "onButtonDown", press(DOWN));
    h.rerender({ onReorder: latest });
    expect(h.grabbed()).toEqual(["a"]);
    h.send("a", "onOKButton", press(A));
    expect(stale).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledTimes(1);
    expect(h.order()).toEqual(["a", "b", "c"]);
    expect(h.positions()).toEqual([null, null, null]);
  });

  it("works with frozen items, duplicate ids, odd ids and missing texts, throwing nothing", () => {
    const frozen = items("a", "b", "c").map((i) => Object.freeze(i));
    Object.freeze(frozen);
    const saves = vi.fn();
    const a = hosted([], { items: frozen, onReorder: saves });
    a.send("a", "onOKButton", press(A));
    a.send("a", "onButtonDown", press(DOWN));
    a.send("a", "onOKButton", press(A));
    a.send("a", "onOKButton", press(A));
    a.send("a", "onButtonDown", press(DOWN));
    a.send("a", "onCancelButton", press(B));
    expect(saves).toHaveBeenCalledWith(["b", "a", "c"]);
    expect(frozen.map((i) => i.id)).toEqual(["a", "b", "c"]);

    const dup = hosted(["x", "x", "y"]);
    expect(dup.root.children).toHaveLength(3);
    dup.send("x", "onOKButton", press(A));
    dup.send("x", "onButtonDown", press(DOWN));
    expect(() => dup.send("x", "onOKButton", press(A))).not.toThrow();

    const odd = ['a"b', "c]d", "e f", "g\\h"];
    const oddSave = vi.fn();
    const o = hosted(odd, { onReorder: oddSave });
    o.send(odd[0], "onOKButton", press(A));
    o.send(odd[0], "onButtonDown", press(DOWN));
    o.send(odd[0], "onOKButton", press(A));
    expect(oddSave).toHaveBeenCalledWith([odd[1], odd[0], odd[2], odd[3]]);

    const bare = hosted(["a", "b"], { texts: undefined });
    bare.send("a", "onOKButton", press(A));
    expect(footer(bare.target("a"), bare.t("a")).a).toBeNull();
    bare.send("a", "onButtonDown", press(DOWN));
    expect(() => bare.send("a", "onOKButton", press(A))).not.toThrow();
  });

  it("survives presses whose stopping methods throw, and a throwing scroll or frame cancel", () => {
    const refuse = () => {
      throw new Error("no");
    };
    const scroll = scrolls();
    Element.prototype.scrollIntoView = refuse;
    frame.cancel.mockImplementation(refuse);
    try {
      const onReorder = vi.fn();
      const h = hosted(["a", "b", "c"], { onReorder });
      const broken = (button: number) => {
        const p = press(button);
        Object.assign(p, {
          preventDefault: refuse,
          stopPropagation: refuse,
          stopImmediatePropagation: refuse,
        });
        Object.assign(p.detail.event, { preventDefault: refuse, stopPropagation: refuse });
        return p;
      };
      h.send("a", "onOKButton", broken(A));
      expect(h.send("a", "onButtonDown", broken(DOWN))).toBe(true);
      expect(() => frame.run()).not.toThrow();
      h.send("a", "onButtonDown", broken(UP));
      h.send("a", "onOKButton", broken(A));
      h.send("b", "onOKButton", broken(A));
      h.send("b", "onCancelButton", broken(B));
      expect(() => h.unmount()).not.toThrow();
      expect(onReorder).not.toHaveBeenCalled();
    } finally {
      scroll.restore();
    }
  });

  it("reads nothing from the global window's sizes or the global document in a second page", () => {
    const page = embeddedPage();
    const own = frames(page.win);
    const reads = globalReads();
    try {
      const onReorder = vi.fn();
      const host = hostPort();
      const h = mount({ items: items("a", "b", "c"), onReorder }, { ui: host.ui, doc: page.doc });
      const send = (id: string, name: string, ...args: unknown[]) =>
        deliver(host.inputs(h.target(id)), name, ...args);
      send("a", "onOKButton", press(A));
      send("a", "onButtonDown", press(DOWN));
      own.run();
      send("a", "onOKButton", press(A));
      send("b", "onOKButton", press(A));
      send("b", "onCancelButton", press(B));
      expect(onReorder).toHaveBeenCalledTimes(1);
      expect(reads.reads).toEqual([]);
    } finally {
      reads.restore();
      own.restore();
      page.remove();
    }
  });

  it("never runs a row action in A mode, where A grabs", () => {
    const action = vi.fn();
    const h = hosted(["a", "b"], { rowAction: action, rowActionText: "Pin" });
    h.send("a", "onOKButton", press(A));
    h.send("a", "onOKButton", press(A));
    act(() => h.target("a").click());
    expect(action).not.toHaveBeenCalled();
    expect(footer(h.target("b"), h.t("b")).a).toBe("Grab");
  });

  describe("Y mode", () => {
    it("runs the row action on A and taps, and grabs on Y", () => {
      const listeners = recordListeners();
      try {
        const action = vi.fn();
        const onReorder = vi.fn();
        const h = hosted(["a", "b", "c"], {
          grabButton: "y",
          rowAction: (i: Item) => action(i.id),
          rowActionText: "Pin",
          onReorder,
        });
        expect(footer(h.target("a"), h.t("a"))).toEqual({
          a: "Pin",
          b: null,
          x: null,
          y: "Grab",
          menu: null,
          up: null,
          down: null,
        });
        h.send("a", "onActivate", press(A));
        act(() => h.target("a").click());
        expect(action.mock.calls).toEqual([["a"], ["a"]]);
        expect(h.grabbed()).toEqual([]);
        const y = press(Y);
        expect(h.send("a", "onButtonDown", y)).toBe(true);
        expect(absorbed(y)).toBe(true);
        expect(h.grabbed()).toEqual(["a"]);
        expect(footer(h.target("a"), h.t("a"))).toEqual({
          a: "Drop",
          b: "Cancel",
          x: null,
          y: "Drop",
          menu: null,
          up: "Up",
          down: "Down",
        });
        expect(listeners.added).toEqual(["pointerdown"]);
        expect(onReorder).not.toHaveBeenCalled();
      } finally {
        listeners.restore();
      }
    });

    it("drops on A without the row action, and on Y", () => {
      const action = vi.fn();
      const onReorder = vi.fn();
      const h = hosted(["a", "b", "c"], { grabButton: "y", rowAction: action, onReorder });
      h.send("a", "onButtonDown", press(Y));
      h.send("a", "onButtonDown", press(DOWN));
      const a = press(A);
      h.send("a", "onOKButton", a);
      h.send("a", "onActivate", { detail: { event: a.detail.event } });
      expect(onReorder).toHaveBeenCalledTimes(1);
      expect(onReorder).toHaveBeenCalledWith(["b", "a", "c"]);
      expect(action).not.toHaveBeenCalled();
      h.send("a", "onButtonDown", press(Y));
      h.send("a", "onButtonDown", press(DOWN));
      h.send("a", "onButtonDown", press(Y));
      expect(onReorder).toHaveBeenCalledTimes(2);
      expect(h.grabbed()).toEqual([]);
    });

    it("ignores activation and repeats on the grabbed row; Y moves the grab", () => {
      const action = vi.fn();
      const onReorder = vi.fn();
      const h = hosted(["a", "b", "c"], { grabButton: "y", rowAction: action, onReorder });
      h.send("a", "onButtonDown", press(Y));
      h.send("a", "onActivate", press(A));
      expect(action).not.toHaveBeenCalled();
      const repeat = press(Y, true);
      expect(h.send("a", "onButtonDown", repeat)).toBe(false);
      expect(untouched(repeat)).toBe(true);
      expect(h.grabbed()).toEqual(["a"]);
      for (const button of [X, 8]) {
        const p = press(button);
        expect(h.send("a", "onButtonDown", p)).toBe(false);
        expect(untouched(p)).toBe(true);
      }
      h.send("b", "onButtonDown", press(Y));
      expect(h.grabbed()).toEqual(["b"]);
      expect(onReorder).not.toHaveBeenCalled();
    });

    it("does nothing on A or a click without a row action, and keeps the target a stop", () => {
      const h = hosted(["a", "b"], { grabButton: "y" });
      expect(h.t("a").onActivate).toBeTypeOf("function");
      h.send("a", "onActivate", press(A));
      act(() => h.target("a").click());
      expect(h.grabbed()).toEqual([]);
    });

    it("runs the row action once for a held A", () => {
      const action = vi.fn();
      const h = hosted(["a", "b"], { grabButton: "y", rowAction: action });
      const held = [press(A), press(A, true), press(A, true)];
      for (const p of held) {
        h.send("a", "onButtonDown", p);
        h.send("a", "onActivate", p.detail.event);
      }
      expect(action).toHaveBeenCalledTimes(1);
      expect(h.grabbed()).toEqual([]);
      for (const p of held.slice(1)) expect(untouched(p)).toBe(true);
    });
  });

  describe("X mode", () => {
    it("runs the row action on A and taps, grabs on X, and drops only on A", () => {
      const listeners = recordListeners();
      try {
        const action = vi.fn();
        const onReorder = vi.fn();
        const h = hosted(["a", "b", "c"], {
          grabButton: "x",
          rowAction: (i: Item) => action(i.id),
          rowActionText: "Open",
          onReorder,
        });
        expect(footer(h.target("a"), h.t("a"))).toEqual({
          a: "Open",
          b: null,
          x: "Grab",
          y: null,
          menu: null,
          up: null,
          down: null,
        });
        h.send("a", "onActivate", press(A));
        act(() => h.target("a").click());
        expect(action.mock.calls).toEqual([["a"], ["a"]]);
        expect(h.grabbed()).toEqual([]);
        expect(listeners.added).toEqual([]);
        const x = press(X);
        expect(h.send("a", "onButtonDown", x)).toBe(true);
        expect(absorbed(x)).toBe(true);
        expect(h.grabbed()).toEqual(["a"]);
        expect(footer(h.target("a"), h.t("a"))).toEqual({
          a: "Drop",
          b: "Cancel",
          x: null,
          y: null,
          menu: null,
          up: "Up",
          down: "Down",
        });
        expect(listeners.added).toEqual(["pointerdown"]);
        h.send("a", "onButtonDown", press(DOWN));
        const again = press(X);
        expect(h.send("a", "onButtonDown", again)).toBe(true);
        expect(absorbed(again)).toBe(true);
        expect(h.grabbed()).toEqual(["a"]);
        expect(h.visual()).toEqual(["b", "a", "c"]);
        const a = press(A);
        h.send("a", "onOKButton", a);
        h.send("a", "onActivate", { detail: { event: a.detail.event } });
        expect(onReorder).toHaveBeenCalledTimes(1);
        expect(onReorder).toHaveBeenCalledWith(["b", "a", "c"]);
        expect(action.mock.calls).toEqual([["a"], ["a"]]);
        expect(h.grabbed()).toEqual([]);
      } finally {
        listeners.restore();
      }
    });

    it("runs the row action from the A callback alone, once even when the activation follows", () => {
      const action = vi.fn();
      const h = hosted(["a", "b"], { grabButton: "x", rowAction: (i: Item) => action(i.id) });
      const a = press(A);
      h.send("a", "onOKButton", a);
      expect(action.mock.calls).toEqual([["a"]]);
      h.send("a", "onActivate", { detail: { event: a.detail.event } });
      expect(action.mock.calls).toEqual([["a"]]);
      const b = press(A);
      h.send("b", "onActivate", { detail: { event: b.detail.event } });
      h.send("b", "onOKButton", b);
      h.send("b", "onOKButton", press(A, true));
      expect(action.mock.calls).toEqual([["a"], ["b"]]);
      expect(h.grabbed()).toEqual([]);
    });

    it("undoes on B, leaves repeated X and other buttons alone, and moves the grab with X", () => {
      const onReorder = vi.fn();
      const h = hosted(["a", "b", "c"], { grabButton: "x", rowAction: vi.fn(), onReorder });
      h.send("a", "onButtonDown", press(X));
      h.send("a", "onButtonDown", press(DOWN));
      const b = press(B);
      expect(h.send("a", "onButtonDown", b)).toBe(true);
      expect(absorbed(b)).toBe(true);
      expect(h.grabbed()).toEqual([]);
      expect(h.positions()).toEqual([null, null, null]);
      h.send("a", "onButtonDown", press(X));
      const repeat = press(X, true);
      expect(h.send("a", "onButtonDown", repeat)).toBe(false);
      expect(untouched(repeat)).toBe(true);
      for (const button of [Y, MENU, 8]) {
        const p = press(button);
        expect(h.send("a", "onButtonDown", p)).toBe(false);
        expect(untouched(p)).toBe(true);
      }
      expect(h.grabbed()).toEqual(["a"]);
      h.send("b", "onButtonDown", press(X));
      expect(h.grabbed()).toEqual(["b"]);
      expect(onReorder).not.toHaveBeenCalled();
    });

    it("grabs nothing from the keyboard, where Enter runs the row action", () => {
      const action = vi.fn();
      const h = mount(
        { items: items("a", "b"), grabButton: "x", rowAction: (i: Item) => action(i.id) },
        { ui: false },
      );
      expect(key(h.target("a"), "Enter").defaultPrevented).toBe(true);
      expect(key(h.target("a"), "ArrowDown").defaultPrevented).toBe(false);
      expect(action.mock.calls).toEqual([["a"]]);
      expect(h.grabbed()).toEqual([]);
    });
  });

  describe("Row parts and the row menu", () => {
    it("draws an icon, a description, a control and the selected mark in the row", () => {
      const h = hosted(["a", "b"], {
        rowParts: (i: Item) => ({
          icon: <span data-icon={i.id} />,
          description: `About ${i.id}`,
          control: <span data-control={i.id} />,
          selected: i.id === "b",
        }),
      });
      const target = h.target("a");
      expect(target.firstElementChild?.className).toBe("sh-row__icon");
      expect(target.querySelector(".sh-row__icon [data-icon]")?.getAttribute("data-icon")).toBe(
        "a",
      );
      expect(target.querySelector(".sh-row__text .sh-row__desc")?.textContent).toBe("About a");
      expect(target.lastElementChild?.className).toBe("sh-row__control");
      expect(h.row("a").querySelector(".sh-row")?.hasAttribute("data-sh-selected")).toBe(false);
      expect(h.row("b").querySelector(".sh-row")?.getAttribute("data-sh-selected")).toBe("true");
      h.send("a", "onOKButton", press(A));
      h.send("a", "onButtonDown", press(DOWN));
      expect(h.visual()).toEqual(["b", "a"]);
    });

    it("opens the row menu on a fresh ≡ while idle, never on the grabbed row", () => {
      const opened = vi.fn();
      const h = hosted(["a", "b"], {
        grabButton: "x",
        rowAction: vi.fn(),
        rowMenu: (i: Item) => opened(i.id),
        rowMenuText: "Options",
      });
      expect(footer(h.target("a"), h.t("a")).menu).toBe("Options");
      const menu = press(MENU);
      expect(h.send("a", "onButtonDown", menu)).toBe(true);
      expect(absorbed(menu)).toBe(true);
      const repeat = press(MENU, true);
      expect(h.send("a", "onButtonDown", repeat)).toBe(false);
      expect(untouched(repeat)).toBe(true);
      expect(opened.mock.calls).toEqual([["a"]]);
      h.send("b", "onButtonDown", press(X));
      expect(footer(h.target("b"), h.t("b")).menu).toBeNull();
      const held = press(MENU);
      expect(h.send("b", "onButtonDown", held)).toBe(false);
      expect(untouched(held)).toBe(true);
      expect(opened.mock.calls).toEqual([["a"]]);
      expect(h.grabbed()).toEqual(["b"]);
    });

    it("gives the menu a grab that picks the row up and brings focus back to it", () => {
      const focus = vi.fn(() => true);
      let grab: (() => void) | null = null;
      const onReorder = vi.fn();
      const h = hosted(
        ["a", "b", "c"],
        {
          grabButton: "x",
          rowAction: vi.fn(),
          onReorder,
          rowMenu: (_: Item, g: () => void) => {
            grab = g;
          },
        },
        { focus: { moveTo: focus } },
      );
      h.send("b", "onButtonDown", press(MENU));
      h.rerender({ items: items("a", "b", "c") });
      act(() => grab?.());
      expect(h.grabbed()).toEqual(["b"]);
      frame.run();
      expect(focus).toHaveBeenCalledWith(h.target("b"));
      h.send("b", "onButtonDown", press(UP));
      h.send("b", "onOKButton", press(A));
      expect(onReorder).toHaveBeenCalledWith(["b", "a", "c"]);
      h.rerender({ items: items("a", "c") });
      act(() => grab?.());
      expect(h.grabbed()).toEqual([]);
    });
    it("opens the entries a row menu answers with under the row, titled, and gives focus back", () => {
      const focus = vi.fn(() => true);
      const run = vi.fn();
      const h = hosted(
        ["a", "b"],
        {
          grabButton: "x",
          rowAction: vi.fn(),
          rowMenu: (i: Item) =>
            i.id === "a" ? [{ id: "pin", label: `Pin ${i.id}`, onSelect: run }] : [],
          rowMenuText: "Options",
          rowMenuTitle: "Shelf",
        },
        { focus: { moveTo: focus } },
      );
      h.send("b", "onButtonDown", press(MENU));
      expect(h.row("b").querySelector('[role="menu"]')).toBeNull();
      h.send("a", "onButtonDown", press(MENU));
      const list = h.row("a").querySelector(".sh-row__after .sh-dropdown [role='menu']");
      expect(list?.getAttribute("aria-label")).toBe("Shelf");
      const entry = list?.querySelector('[role="menuitem"]') as HTMLElement;
      expect(entry.textContent).toBe("Pin a");
      act(() => entry.click());
      expect(run).toHaveBeenCalledTimes(1);
      expect(h.row("a").querySelector('[role="menu"]')).toBeNull();
      expect(focus).toHaveBeenLastCalledWith(h.target("a"));
    });

    it("opens the row menu on A, a tap and Enter without a row action, and grabs on X", () => {
      const opened = vi.fn();
      const h = hosted(["a", "b"], {
        grabButton: "x",
        rowMenu: (i: Item) => opened(i.id),
        rowActionText: "Actions",
      });
      expect(footer(h.target("a"), h.t("a")).a).toBe("Actions");
      const titled = hosted(["c"], {
        grabButton: "x",
        rowMenu: () => [{ id: "pin", label: "Pin", onSelect: vi.fn() }],
        rowMenuTitle: (i: Item) => `Shelf ${i.id}`,
      });
      titled.send("c", "onOKButton", press(A));
      expect(titled.row("c").querySelector("[role='menu']")?.getAttribute("aria-label")).toBe(
        "Shelf c",
      );
      const a = press(A);
      h.send("a", "onOKButton", a);
      h.send("a", "onActivate", a.detail.event);
      act(() => h.target("b").click());
      expect(opened.mock.calls).toEqual([["a"], ["b"]]);
      h.send("a", "onButtonDown", press(X));
      expect(h.grabbed()).toEqual(["a"]);
      const keys = mount(
        { items: items("a", "b"), grabButton: "x", rowMenu: (i: Item) => opened(i.id) },
        { ui: false },
      );
      expect(key(keys.target("b"), "Enter").defaultPrevented).toBe(true);
      expect(opened).toHaveBeenLastCalledWith("b");
    });
  });

  describe("Keyboard fallback", () => {
    it("grabs, moves and drops with the keys on the target alone", () => {
      const listeners = recordListeners();
      try {
        const onReorder = vi.fn();
        const h = mount({ items: items("a", "b", "c"), onReorder }, { ui: false });
        expect(h.order()).toEqual(["a", "b", "c"]);
        expect(h.row("a").querySelector("button")).not.toBeNull();
        const enter = key(h.target("a"), "Enter");
        expect(enter.defaultPrevented).toBe(true);
        expect(h.grabbed()).toEqual(["a"]);
        expect(key(h.target("a"), "ArrowDown").defaultPrevented).toBe(true);
        expect(key(h.target("a"), "ArrowDown", { repeat: true }).defaultPrevented).toBe(true);
        expect(h.visual()).toEqual(["b", "c", "a"]);
        key(h.target("a"), " ");
        expect(onReorder).toHaveBeenCalledTimes(1);
        expect(onReorder).toHaveBeenCalledWith(["b", "c", "a"]);
        expect(listeners.added.filter((t) => t.startsWith("key"))).toEqual([]);
      } finally {
        listeners.restore();
      }
    });

    it("cancels with Escape on the grabbed row, and leaves keys alone while idle", () => {
      const onReorder = vi.fn();
      const h = mount({ items: items("a", "b", "c"), onReorder }, { ui: false });
      expect(key(h.target("a"), "ArrowDown").defaultPrevented).toBe(false);
      expect(key(h.target("a"), "Escape").defaultPrevented).toBe(false);
      key(h.target("a"), "Enter");
      key(h.target("a"), "ArrowDown");
      expect(key(h.target("a"), "Escape").defaultPrevented).toBe(true);
      expect(h.grabbed()).toEqual([]);
      expect(h.positions()).toEqual([null, null, null]);
      expect(onReorder).not.toHaveBeenCalled();
    });
  });
});
