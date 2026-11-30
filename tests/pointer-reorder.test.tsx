import { act } from "react";
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShProvider, useShPointerReorder } from "../src";
import {
  A,
  DOWN,
  boxes,
  clickOn,
  deliver,
  embeddedPage,
  fire,
  globalReads,
  frames,
  hostPort,
  items,
  mount,
  pointerEvent,
  press,
  timers,
  unmountAll,
} from "./reorder-helpers";
import { reactErrorListener } from "./helpers";

let timer: ReturnType<typeof timers>;
let frame: ReturnType<typeof frames>;
let box: ReturnType<typeof boxes>;
const cleanups: Array<() => void> = [];
beforeEach(() => {
  timer = timers();
  frame = frames();
  box = boxes();
});
afterEach(() => {
  unmountAll();
  while (cleanups.length) cleanups.pop()?.();
  timer.restore();
  frame.restore();
  box.mockRestore();
});

interface PlainProps {
  ids: string[];
  onReorder?: (ids: string[]) => void;
  area?: boolean;
  label?: boolean;
  onActivate?: (id: string) => void;
  onAction?: (id: string) => void;
  onRender?: (drag: ReturnType<typeof useShPointerReorder>) => void;
  onMoveTo?: (id: string, place: string) => void;
  flow?: "vertical" | "horizontal";
}

// A caller's own container of rows, using the hold-drag directly.
function Plain(p: PlainProps) {
  const drag = useShPointerReorder({
    ids: p.ids,
    onReorder: p.onReorder ?? (() => undefined),
    onMoveTo: p.onMoveTo,
    flow: p.flow,
  });
  p.onRender?.(drag);
  return (
    <div
      className="plain"
      onPointerDown={drag.onPointerDown}
      style={{ display: "flex", flexDirection: p.flow === "horizontal" ? "row" : "column" }}
    >
      {p.ids.map((id) => {
        const order = drag.positionOf(id);
        return (
          <div
            key={id}
            data-sh-reorder-row={id}
            data-sh-lifted={drag.lifted === id ? "true" : undefined}
            style={order === undefined ? undefined : { order }}
            onClick={() => p.onActivate?.(id)}
          >
            <span
              className="area"
              data-sh-reorder-target={p.area === false ? undefined : ""}
              data-sh-reorder-label={p.label ? "" : undefined}
            >{`Note ${id}`}</span>
            <button
              type="button"
              className="action"
              onClick={(e) => {
                e.stopPropagation();
                p.onAction?.(id);
              }}
            >
              act
            </button>
          </div>
        );
      })}
    </div>
  );
}

function render(element: ReactElement, doc: Document = document) {
  const container = doc.createElement("div");
  doc.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(<ShProvider pluginId="game-notes">{element}</ShProvider>));
  let gone = false;
  const unmount = () => {
    if (gone) return;
    gone = true;
    act(() => root.unmount());
    container.remove();
  };
  cleanups.push(unmount);
  const row = (id: string) =>
    Array.from(container.querySelectorAll<HTMLElement>("[data-sh-reorder-row]")).find(
      (r) => r.getAttribute("data-sh-reorder-row") === id,
    ) as HTMLElement;
  const rows = () => Array.from(container.querySelectorAll<HTMLElement>("[data-sh-reorder-row]"));
  return {
    container,
    rerender: (next: ReactElement) =>
      act(() => root.render(<ShProvider pluginId="game-notes">{next}</ShProvider>)),
    unmount,
    row,
    area: (id: string) => row(id).querySelector(".area, [data-sh-reorder-target]") as HTMLElement,
    action: (id: string) => row(id).querySelector(".action, button") as HTMLElement,
    lifted: () =>
      rows()
        .filter((r) => r.getAttribute("data-sh-lifted") === "true")
        .map((r) => r.getAttribute("data-sh-reorder-row")),
    positions: () => rows().map((r) => (r.style.order === "" ? null : r.style.order)),
    visual: () =>
      rows()
        .map((r, i) => [r, r.style.order === "" ? i : Number(r.style.order)] as const)
        .sort((a, b) => a[1] - b[1])
        .map(([r]) => r.getAttribute("data-sh-reorder-row")),
    order: () => rows().map((r) => r.getAttribute("data-sh-reorder-row")),
  };
}

// React DOM's own: the selection listener of a root, and the enter and leave listeners it adds to
// a document once.
const REACT_OWN = ["selectionchange", "mouseover", "mouseout"];

// The listener methods a target had before any spy, kept from the first look at it, since a test
// may record a target twice.
const OWN_METHODS = new WeakMap<EventTarget, { add: Function; remove: Function }>();
function ownMethods(target: EventTarget) {
  let methods = OWN_METHODS.get(target);
  if (!methods) {
    methods = { add: target.addEventListener, remove: target.removeEventListener };
    OWN_METHODS.set(target, methods);
  }
  return methods;
}

// Records listener registration on the document and the window, passing it through.
function listeners(doc: Document = document, win: Window = window) {
  const added: Array<[string, unknown, unknown]> = [];
  const removed: Array<[string, unknown, unknown]> = [];
  const spies = [doc, win].flatMap((target) => {
    const { add, remove } = ownMethods(target);
    return [
      vi.spyOn(target, "addEventListener").mockImplementation((...args) => {
        if (!REACT_OWN.includes(args[0]) && !reactErrorListener(args[0], args[1]))
          added.push([args[0], args[1], args[2]]);
        add.apply(target, args);
      }),
      vi.spyOn(target, "removeEventListener").mockImplementation((...args) => {
        if (!reactErrorListener(args[0], args[1])) removed.push([args[0], args[1], args[2]]);
        remove.apply(target, args);
      }),
    ];
  });
  cleanups.push(() => {
    for (const s of spies) s.mockRestore();
  });
  const live = () =>
    added.filter(([t, f, o]) => !removed.some(([t2, f2, o2]) => t2 === t && f2 === f && o2 === o));
  return { added, removed, live, types: () => added.map(([t]) => t) };
}

// Holds a's drag area by touch at `y`, until the hold completes.
function lift(h: ReturnType<typeof render>, id = "a", y = 20, init = {}) {
  fire(h.area(id), "pointerdown", { y, ...init });
  timer.run();
}

describe("Pointer reorder", () => {
  it("starts one timer and the press's listeners on its own document", () => {
    const l = listeners();
    const h = render(<Plain ids={["a", "b", "c"]} />);
    const seen = vi.fn();
    h.container.addEventListener("pointerdown", seen);
    const down = fire(h.area("a"), "pointerdown");
    expect(timer.set).toHaveBeenCalledTimes(1);
    expect(l.types().sort()).toEqual(
      [
        "contextmenu",
        "pointercancel",
        "pointermove",
        "pointerup",
        "selectstart",
        "touchmove",
        "visibilitychange",
      ].sort(),
    );
    for (const [type, , opts] of l.added) {
      if (type.startsWith("pointer")) expect(opts, type).toBe(true);
    }
    expect(down.defaultPrevented).toBe(false);
    expect(seen).toHaveBeenCalledTimes(1);
  });

  it("lifts the row when the hold completes", () => {
    const onReorder = vi.fn();
    const h = render(<Plain ids={["a", "b", "c"]} onReorder={onReorder} />);
    lift(h);
    expect(h.lifted()).toEqual(["a"]);
    expect(h.positions()).toEqual(["0", "1", "2"]);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("leaves a tap as it is", () => {
    const l = listeners();
    const onActivate = vi.fn();
    const h = render(<Plain ids={["a", "b", "c"]} onActivate={onActivate} />);
    const down = fire(h.area("a"), "pointerdown");
    const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    act(() => {
      h.area("a").dispatchEvent(menu);
    });
    const up = fire(document, "pointerup");
    expect(timer.clear).toHaveBeenCalledTimes(1);
    expect(timer.waiting()).toBe(0);
    expect(h.lifted()).toEqual([]);
    expect([down, menu, up].map((e) => e.defaultPrevented)).toEqual([false, false, false]);
    clickOn(h.area("a"));
    expect(onActivate).toHaveBeenCalledWith("a");
    expect(l.live()).toEqual([]);
  });

  it("gives up the hold when the press moves more than 8 px", () => {
    const l = listeners();
    const h = render(<Plain ids={["a", "b", "c"]} />);
    fire(h.area("a"), "pointerdown", { y: 20 });
    const move = fire(document, "pointermove", { y: 29 });
    expect(timer.clear).toHaveBeenCalledTimes(1);
    timer.run();
    expect(h.lifted()).toEqual([]);
    expect(move.defaultPrevented).toBe(false);
    expect(l.live()).toEqual([]);
  });

  it("lifts nothing for a pen, another button or a press off the drag area", () => {
    const l = listeners();
    const h = render(<Plain ids={["a", "b", "c"]} />);
    fire(h.area("a"), "pointerdown", { kind: "pen" });
    fire(h.area("a"), "pointerdown", { kind: "mouse", button: 2, buttons: 2 });
    fire(h.action("a"), "pointerdown");
    timer.run();
    expect(h.lifted()).toEqual([]);
    expect(timer.set).not.toHaveBeenCalled();
    expect(l.added).toEqual([]);
  });

  it("places the row by its neighbors' middles, rendering only on a change", () => {
    const onReorder = vi.fn();
    let renders = 0;
    const h = render(
      <Plain ids={["a", "b", "c", "d"]} onReorder={onReorder} onRender={() => renders++} />,
    );
    lift(h);
    fire(document, "pointermove", { y: 110 });
    expect(h.visual()).toEqual(["b", "c", "a", "d"]);
    const before = renders;
    fire(document, "pointermove", { y: 115 });
    expect(renders).toBe(before);
    expect(h.visual()).toEqual(["b", "c", "a", "d"]);
    fire(document, "pointermove", { y: 150 });
    expect(h.visual()).toEqual(["b", "c", "d", "a"]);
    expect(h.order()).toEqual(["a", "b", "c", "d"]);
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("saves once on the release and leaves only the after-drag listeners", () => {
    const l = listeners();
    const onReorder = vi.fn();
    const h = render(<Plain ids={["a", "b", "c", "d"]} onReorder={onReorder} />);
    lift(h);
    fire(document, "pointermove", { y: 110 });
    const saved = onReorder.mock.calls.length;
    fire(document, "pointerup", { y: 110 });
    expect(saved).toBe(0);
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(["b", "c", "a", "d"]);
    expect(h.lifted()).toEqual([]);
    expect(h.positions()).toEqual([null, null, null, null]);
    expect(l.live().map(([t, , o]) => [t, o])).toEqual([
      ["click", true],
      ["pointerdown", true],
    ]);
    expect(timer.waiting()).toBe(0);
  });

  it("hands a row dropped on another list's place to the caller, and keeps the order", () => {
    const onReorder = vi.fn();
    const onMoveTo = vi.fn();
    const other = document.createElement("div");
    other.setAttribute("data-sh-drop-place", "smart");
    document.body.appendChild(other);
    const at = vi.fn((_x: number, y: number) => (y > 500 ? other : null));
    Object.defineProperty(document, "elementFromPoint", { value: at, configurable: true });
    const h = render(<Plain ids={["a", "b", "c"]} onReorder={onReorder} onMoveTo={onMoveTo} />);
    lift(h);
    fire(document, "pointermove", { y: 600 });
    fire(document, "pointerup", { y: 600 });
    expect(onMoveTo).toHaveBeenCalledWith("a", "smart");
    expect(onReorder).not.toHaveBeenCalled();
    lift(h);
    fire(document, "pointermove", { y: 110 });
    fire(document, "pointerup", { y: 110 });
    expect(onMoveTo).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledTimes(1);
    Reflect.deleteProperty(document, "elementFromPoint");
    other.remove();
  });

  it("stops the click that follows a drag, and only that one", () => {
    for (const run of ["click", "new press"]) {
      const l = listeners();
      const onActivate = vi.fn();
      const h = render(<Plain ids={["a", "b", "c"]} onActivate={onActivate} />);
      lift(h);
      fire(document, "pointermove", { y: 110 });
      fire(document, "pointerup", { y: 110 });
      if (run === "click") {
        clickOn(h.area("a"));
        expect(onActivate).not.toHaveBeenCalled();
      } else {
        fire(h.area("b"), "pointerdown", { id: 2, y: 60 });
        fire(document, "pointerup", { id: 2, y: 60 });
        clickOn(h.area("b"));
        expect(onActivate).toHaveBeenCalledWith("b");
      }
      expect(l.live(), run).toEqual([]);
      h.unmount();
    }
  });

  it("ends the drag unsaved on a cancel, a missed release or a hidden page", () => {
    const endings: Array<() => void> = [
      () => fire(document, "pointercancel"),
      () => fire(document, "pointermove", { y: 110, buttons: 0 }),
      () => {
        Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
        act(() => {
          document.dispatchEvent(new Event("visibilitychange"));
        });
      },
    ];
    for (const ending of endings) {
      const l = listeners();
      const onReorder = vi.fn();
      const h = render(<Plain ids={["a", "b", "c"]} onReorder={onReorder} />);
      lift(h);
      fire(document, "pointermove", { y: 70 });
      ending();
      delete (document as unknown as Record<string, unknown>).visibilityState;
      expect(h.lifted()).toEqual([]);
      expect(h.positions()).toEqual([null, null, null]);
      expect(l.live()).toEqual([]);
      fire(document, "pointerup");
      expect(onReorder).not.toHaveBeenCalled();
      h.unmount();
    }
  });

  it("listens and times through the embedded page's own document and window", () => {
    const iframe = document.createElement("iframe");
    document.body.appendChild(iframe);
    cleanups.push(() => iframe.remove());
    const doc = iframe.contentDocument as Document;
    const win = iframe.contentWindow as Window;
    const own = timers(win);
    cleanups.push(own.restore);
    const main = listeners();
    const inner = listeners(doc, win);
    const onReorder = vi.fn();
    const h = render(<Plain ids={["a", "b", "c"]} onReorder={onReorder} />, doc);
    fire(h.area("a"), "pointerdown", { y: 20 });
    own.run();
    fire(doc, "pointermove", { y: 110 });
    fire(doc, "pointerup", { y: 110 });
    expect(onReorder).toHaveBeenCalledWith(["b", "c", "a"]);
    expect(own.set).toHaveBeenCalledTimes(1);
    expect(timer.set).not.toHaveBeenCalled();
    expect(inner.types()).toContain("pointermove");
    expect(main.added).toEqual([]);
  });

  it("reads nothing from the global window's sizes or the global document in a second page", () => {
    const page = embeddedPage();
    const own = timers(page.win);
    const reads = globalReads();
    try {
      const onReorder = vi.fn();
      const h = render(<Plain ids={["a", "b", "c"]} onReorder={onReorder} />, page.doc);
      fire(h.area("a"), "pointerdown", { y: 20 });
      own.run();
      fire(page.doc, "pointermove", { y: 110 });
      fire(page.doc, "pointerup", { y: 110 });
      expect(onReorder).toHaveBeenCalledTimes(1);
      expect(reads.reads).toEqual([]);
    } finally {
      reads.restore();
      own.restore();
      page.remove();
    }
  });

  it("lets only the first of two pointers lift", () => {
    const h = render(<Plain ids={["a", "b", "c"]} />);
    fire(h.area("a"), "pointerdown", { id: 1 });
    fire(h.area("b"), "pointerdown", { id: 2, y: 60 });
    timer.run();
    expect(h.lifted()).toEqual(["a"]);
    fire(document, "pointermove", { id: 2, y: 110 });
    expect(h.visual()).toEqual(["a", "b", "c"]);
  });

  it("ends the drag unsaved when the lifted item goes away, and cleans up on unmount", () => {
    const l = listeners();
    const onReorder = vi.fn();
    const h = render(<Plain ids={["a", "b", "c"]} onReorder={onReorder} />);
    lift(h);
    fire(document, "pointermove", { y: 70 });
    h.rerender(<Plain ids={["b", "c"]} onReorder={onReorder} />);
    expect(h.lifted()).toEqual([]);
    fire(document, "pointerup", { y: 70 });
    expect(onReorder).not.toHaveBeenCalled();

    fire(h.area("b"), "pointerdown", { y: 20 });
    h.unmount();
    expect(timer.waiting()).toBe(0);
    expect(l.live()).toEqual([]);
    timer.run();
    fire(document, "pointerup");
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("saves through the latest callback, drops the order the caller ignores, and keeps frozen items", () => {
    const stale = vi.fn();
    const latest = vi.fn();
    const frozen = Object.freeze(["a", "b", "c"]) as string[];
    const h = render(<Plain ids={frozen} onReorder={stale} />);
    lift(h);
    fire(document, "pointermove", { y: 110 });
    h.rerender(<Plain ids={frozen} onReorder={latest} />);
    expect(h.lifted()).toEqual(["a"]);
    fire(document, "pointerup", { y: 110 });
    expect(stale).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledWith(["b", "c", "a"]);
    expect(h.order()).toEqual(["a", "b", "c"]);
    expect(h.positions()).toEqual([null, null, null]);
    expect(frozen).toEqual(["a", "b", "c"]);
  });

  it("throws nothing for duplicate ids, odd ids, no rows or a press whose stopping methods throw", () => {
    const refuse = () => {
      throw new Error("no");
    };
    const odd = ['a"b', "c]d", "e f", "g\\h"];
    const onReorder = vi.fn();
    const h = render(<Plain ids={odd} onReorder={onReorder} />);
    fire(h.area(odd[0]), "pointerdown", { y: 20 });
    timer.run();
    fire(document, "pointermove", { y: 70 });
    fire(document, "pointerup", { y: 70 });
    expect(onReorder).toHaveBeenCalledWith([odd[1], odd[0], odd[2], odd[3]]);

    const dup = render(<Plain ids={["x", "x", "y"]} />);
    fire(dup.container.querySelector(".area") as HTMLElement, "pointerdown");
    timer.run();
    fire(document, "pointermove", { y: 110 });
    fire(document, "pointerup", { y: 110 });
    expect(dup.order()).toEqual(["x", "x", "y"]);

    render(<Plain ids={[]} />);
    fire(document, "pointermove");

    const down = pointerEvent("pointerdown", { y: 20 });
    Object.assign(down, { preventDefault: refuse, stopPropagation: refuse });
    act(() => {
      h.area(odd[0]).dispatchEvent(down);
    });
    timer.run();
    const up = pointerEvent("pointerup", { y: 20 });
    Object.assign(up, { preventDefault: refuse, stopPropagation: refuse });
    act(() => {
      document.dispatchEvent(up);
    });
    expect(h.lifted()).toEqual([]);
  });

  it("ends the drag before a save that throws, and lets the error out of the release", () => {
    const errors: unknown[] = [];
    const onError = (e: ErrorEvent) => {
      errors.push(e.error);
      e.preventDefault();
    };
    window.addEventListener("error", onError);
    cleanups.push(() => window.removeEventListener("error", onError));
    const l = listeners();
    const h = render(
      <Plain
        ids={["a", "b", "c"]}
        onReorder={() => {
          throw new Error("disk full");
        }}
      />,
    );
    lift(h);
    fire(document, "pointermove", { y: 110 });
    fire(document, "pointerup", { y: 110 });
    expect(errors).toEqual([new Error("disk full")]);
    expect(h.lifted()).toEqual([]);
    expect(h.positions()).toEqual([null, null, null]);
    expect(l.live().map(([t]) => t)).toEqual(["click", "pointerdown"]);
  });

  it("ends a controller grab first when a hold starts", () => {
    const host = hostPort();
    const onReorder = vi.fn();
    const h = mount({ items: items("a", "b", "c"), onReorder, pointer: true }, { ui: host.ui });
    deliver(host.inputs(h.target("a")), "onOKButton", press(A));
    deliver(host.inputs(h.target("a")), "onButtonDown", press(DOWN));
    fire(h.target("c"), "pointerdown", { y: 100 });
    expect(h.grabbed()).toEqual([]);
    timer.run();
    fire(document, "pointermove", { y: 59 });
    expect(h.visual()).toEqual(["a", "c", "b"]);
    fire(document, "pointerup", { y: 59 });
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(["a", "c", "b"]);
  });

  it("ends a drag without a save when a controller grab starts", () => {
    const host = hostPort();
    const onReorder = vi.fn();
    const h = mount({ items: items("a", "b", "c"), onReorder, pointer: true }, { ui: host.ui });
    fire(h.target("a"), "pointerdown", { y: 20 });
    timer.run();
    fire(document, "pointermove", { y: 110 });
    deliver(host.inputs(h.target("b")), "onOKButton", press(A));
    expect(h.row("a").hasAttribute("data-sh-lifted")).toBe(false);
    expect(h.grabbed()).toEqual(["b"]);
    fire(document, "pointerup", { y: 110 });
    expect(onReorder).not.toHaveBeenCalled();
  });

  it("shows the would-be order through inline positions alone", () => {
    const h = render(<Plain ids={["a", "b", "c"]} />);
    lift(h);
    fire(document, "pointermove", { y: 110 });
    expect(h.positions()).toEqual(["2", "0", "1"]);
    const list = mount({ items: items("a", "b"), pointer: true }, { ui: false });
    expect(list.root.style.display).toBe("flex");
    expect(list.root.style.flexDirection).toBe("column");
  });

  it("places a row of items side by side by the pointer's left offset, across their gaps", () => {
    box.mockRestore();
    box = boxes({}, { wide: 60, gap: 12 });
    const onReorder = vi.fn();
    const h = render(<Plain ids={["a", "b", "c", "d"]} onReorder={onReorder} flow="horizontal" />);
    fire(h.area("a"), "pointerdown", { x: 20, y: 10 });
    timer.run();
    fire(document, "pointermove", { x: 100, y: 10 });
    expect(h.visual()).toEqual(["a", "b", "c", "d"]);
    fire(document, "pointermove", { x: 105, y: 10 });
    expect(h.visual()).toEqual(["b", "a", "c", "d"]);
    fire(document, "pointermove", { x: 105, y: 300 });
    expect(h.visual()).toEqual(["b", "a", "c", "d"]);
    fire(document, "pointermove", { x: 175, y: 10 });
    expect(h.visual()).toEqual(["b", "c", "a", "d"]);
    fire(document, "pointermove", { x: 110, y: 10 });
    expect(h.visual()).toEqual(["b", "c", "a", "d"]);
    fire(document, "pointermove", { x: 95, y: 10 });
    expect(h.visual()).toEqual(["b", "a", "c", "d"]);
    fire(document, "pointermove", { x: 25, y: 10 });
    expect(h.visual()).toEqual(["a", "b", "c", "d"]);
    fire(document, "pointermove", { x: 260, y: 10 });
    expect(h.visual()).toEqual(["b", "c", "d", "a"]);
    fire(document, "pointerup", { x: 260, y: 10 });
    expect(onReorder).toHaveBeenCalledTimes(1);
    expect(onReorder).toHaveBeenCalledWith(["b", "c", "d", "a"]);
  });

  it("counts the even gap between stacked rows", () => {
    box.mockRestore();
    box = boxes({}, { gap: 20 });
    const h = render(<Plain ids={["a", "b", "c"]} />);
    lift(h);
    fire(document, "pointermove", { y: 75 });
    expect(h.visual()).toEqual(["a", "b", "c"]);
    fire(document, "pointermove", { y: 85 });
    expect(h.visual()).toEqual(["b", "a", "c"]);
  });

  it("gives a caller's own container the positions and the lifted id", () => {
    const seen: Array<[string | null, Array<number | undefined>]> = [];
    const onReorder = vi.fn();
    const h = render(
      <Plain
        ids={["a", "b", "c"]}
        onReorder={onReorder}
        onRender={(d) => seen.push([d.lifted, ["a", "b", "c"].map(d.positionOf)])}
      />,
    );
    lift(h);
    fire(document, "pointermove", { y: 110 });
    expect(seen[seen.length - 1]).toEqual(["a", [2, 0, 1]]);
    fire(document, "pointerup", { y: 110 });
    expect(seen[seen.length - 1]).toEqual([null, [undefined, undefined, undefined]]);
    expect(onReorder).toHaveBeenCalledTimes(1);
  });
});

describe("Reorder list", () => {
  it("lifts with a hold only when the pointer option is on", () => {
    for (const pointer of [false, true]) {
      const onReorder = vi.fn();
      const h = mount({ items: items("a", "b", "c"), onReorder, pointer }, { ui: false });
      fire(h.target("a"), "pointerdown", { y: 20 });
      timer.run();
      fire(document, "pointermove", { y: 110 });
      expect(h.row("a").getAttribute("data-sh-lifted"), String(pointer)).toBe(
        pointer ? "true" : null,
      );
      fire(document, "pointerup", { y: 110 });
      if (pointer) expect(onReorder).toHaveBeenCalledWith(["b", "c", "a"]);
      else expect(onReorder).not.toHaveBeenCalled();
      expect(onReorder.mock.calls.length).toBeLessThanOrEqual(1);
      h.unmount();
    }
  });

  it("ends a controller grab for a hold; a tap never grabs", () => {
    const host = hostPort();
    const onReorder = vi.fn();
    const h = mount({ items: items("a", "b", "c"), onReorder, pointer: true }, { ui: host.ui });
    deliver(host.inputs(h.target("a")), "onOKButton", press(A));
    fire(h.target("b"), "pointerdown", { y: 60 });
    expect(h.grabbed()).toEqual([]);
    timer.run();
    fire(document, "pointermove", { y: 110 });
    fire(document, "pointerup", { y: 110 });
    expect(onReorder).toHaveBeenCalledWith(["a", "c", "b"]);
    fire(h.target("c"), "pointerdown", { id: 3 });
    fire(document, "pointerup", { id: 3 });
    clickOn(h.target("c"));
    expect(h.grabbed()).toEqual([]);
  });
});
