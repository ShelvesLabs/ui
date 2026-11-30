import { act, useLayoutEffect, useRef } from "react";
import type { ReactElement, ReactNode, Ref } from "react";
import { createRoot } from "react-dom/client";
import { vi } from "vitest";
import { ShProvider, ShReorderList } from "../src";
import type { HostUiPort, ShReorderListProps, ShReorderTexts } from "../src";

// The client's button numbers, as the host's `buttonCodes` gives them.
export const BUTTONS = {
  OK: 1,
  CANCEL: 2,
  SECONDARY: 3,
  OPTIONS: 4,
  BUMPER_LEFT: 5,
  BUMPER_RIGHT: 6,
  DIR_UP: 9,
  DIR_DOWN: 10,
  DIR_LEFT: 11,
  DIR_RIGHT: 12,
  SELECT: 13,
  START: 14,
};
export const A = 1;
export const B = 2;
export const X = 3;
export const Y = 4;
export const UP = 9;
export const DOWN = 10;
export const LEFT = 11;
export const RIGHT = 12;
// The menu button (≡).
export const MENU = 14;
// The bumpers and the triggers.
export const OTHERS = [5, 6, 7, 8];

export const TEXTS: ShReorderTexts = {
  grab: "Grab",
  drop: "Drop",
  cancel: "Cancel",
  up: "Up",
  down: "Down",
};

export interface Item {
  id: string;
  label: string;
}

export const items = (...ids: string[]): Item[] => ids.map((id) => ({ id, label: `Note ${id}` }));

type Props = Record<string, unknown>;

// Stand-in for Steam's focus target: a plain element that copies class, style and markers, shows the
// A, B, X, Y and ≡ footer texts as attributes, keeps its latest inputs per element and calls the
// activation callback on a click. `keepElement` keeps its element from the library;
// `dropMarkers` drops the markers it copies.
export function focusableDouble(opts: { keepElement?: boolean; dropMarkers?: boolean } = {}) {
  const latest = new Map<Element, Props>();
  function FocusTarget(props: Props) {
    const own = useRef<HTMLDivElement | null>(null);
    useLayoutEffect(() => {
      if (own.current) latest.set(own.current, props);
    });
    const copied: Props = {};
    for (const [name, value] of Object.entries(props)) {
      const marker = name.startsWith("data-") || name.startsWith("aria-") || name === "role";
      if (marker && !(opts.dropMarkers && name.startsWith("data-sh-"))) copied[name] = value;
    }
    const ref = props.ref as Ref<HTMLElement> | undefined;
    return (
      <div
        {...copied}
        className={props.className as string}
        style={props.style as React.CSSProperties}
        data-ok-text={props.onOKActionDescription as string | undefined}
        data-cancel-text={props.onCancelActionDescription as string | undefined}
        data-x-text={props.onSecondaryActionDescription as string | undefined}
        data-y-text={props.onOptionsActionDescription as string | undefined}
        data-menu-text={props.onMenuActionDescription as string | undefined}
        onClick={props.onActivate as (() => void) | undefined}
        ref={(el) => {
          own.current = el;
          if (opts.keepElement || !ref) return;
          if (typeof ref === "function") ref(el);
          else (ref as { current: unknown }).current = el;
        }}
      >
        {props.children as ReactNode}
      </div>
    );
  }
  return { FocusTarget, inputs: (el: Element | null) => (el ? (latest.get(el) ?? {}) : {}) };
}

export interface Press {
  detail: {
    button: number;
    is_repeat?: boolean;
    event: { preventDefault: () => void; stopPropagation: () => void };
  };
  preventDefault: () => void;
  stopPropagation: () => void;
  stopImmediatePropagation: () => void;
}

// A press as Steam's focus target delivers it, with spies on every stopping method.
export function press(button: number, repeat?: boolean): Press {
  return {
    detail: {
      button,
      is_repeat: repeat,
      event: { preventDefault: vi.fn(), stopPropagation: vi.fn() },
    },
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
    stopImmediatePropagation: vi.fn(),
  };
}

const spies = (p: Press) =>
  [
    p.preventDefault,
    p.stopPropagation,
    p.stopImmediatePropagation,
    p.detail.event.preventDefault,
    p.detail.event.stopPropagation,
  ] as unknown as Array<{ mock: { calls: unknown[] } }>;
export const absorbed = (p: Press) => spies(p).every((s) => s.mock.calls.length > 0);
export const untouched = (p: Press) => spies(p).every((s) => s.mock.calls.length === 0);

// Animation frames of a window, recorded and run when the test says.
export function frames(win: Window = window) {
  const waiting = new Map<number, FrameRequestCallback>();
  let next = 1;
  const request = vi.fn((cb: FrameRequestCallback) => {
    waiting.set(next, cb);
    return next++;
  });
  const cancel = vi.fn((id: number) => void waiting.delete(id));
  const saved = [win.requestAnimationFrame, win.cancelAnimationFrame];
  win.requestAnimationFrame = request as unknown as typeof win.requestAnimationFrame;
  win.cancelAnimationFrame = cancel as unknown as typeof win.cancelAnimationFrame;
  return {
    request,
    cancel,
    waiting: () => waiting.size,
    run: () =>
      act(() => {
        const due = [...waiting.values()];
        waiting.clear();
        for (const cb of due) cb(0);
      }),
    restore: () => {
      [win.requestAnimationFrame, win.cancelAnimationFrame] = saved as [
        typeof win.requestAnimationFrame,
        typeof win.cancelAnimationFrame,
      ];
    },
  };
}

// Records scroll-into-view calls; without it, elements have none, as in the test DOM.
export function scrolls() {
  const calls: Array<[Element, unknown]> = [];
  const proto = Element.prototype as unknown as { scrollIntoView?: (o?: unknown) => void };
  proto.scrollIntoView = function (this: Element, o?: unknown) {
    calls.push([this, o]);
  };
  return { calls, restore: () => void delete proto.scrollIntoView };
}

export interface Harness {
  root: HTMLElement;
  rerender: (props: Partial<ShReorderListProps<Item>> & { items?: Item[] }) => void;
  unmount: () => void;
  row: (id: string) => HTMLElement;
  target: (id: string) => HTMLElement;
  // Ids in document order.
  order: () => string[];
  // Ids in visual order, by the rows' positions (document order without them).
  visual: () => string[];
  positions: () => Array<string | null>;
  grabbed: () => string[];
}

export interface ReorderOptions {
  ui?: HostUiPort | false;
  doc?: Document;
  wrap?: (list: ReactElement) => ReactElement;
}

const mounted: Array<() => void> = [];
export function unmountAll() {
  while (mounted.length) mounted.pop()?.();
}

// Renders a reorder list in a library root, with the host doubles unless `ui` is false.
export function mount(
  props: Partial<ShReorderListProps<Item>> & { items: Item[] },
  options: ReorderOptions = {},
): Harness {
  const doc = options.doc ?? document;
  const container = doc.createElement("div");
  doc.body.appendChild(container);
  const root = createRoot(container);
  let current = props;
  const element = () => {
    const list = (
      <ShReorderList<Item>
        getId={(i) => i.id}
        renderLabel={(i) => i.label}
        renderActions={(i) => <button type="button">{`Open ${i.id}`}</button>}
        onReorder={() => undefined}
        texts={TEXTS}
        {...current}
      />
    );
    return (
      <ShProvider pluginId="game-notes" ui={options.ui === false ? undefined : options.ui}>
        {options.wrap ? options.wrap(list) : list}
      </ShProvider>
    );
  };
  act(() => root.render(element()));
  let gone = false;
  const unmount = () => {
    if (gone) return;
    gone = true;
    act(() => root.unmount());
    container.remove();
  };
  mounted.push(unmount);
  const rows = () => Array.from(container.querySelectorAll<HTMLElement>("li[data-sh-reorder-row]"));
  const row = (id: string) => {
    const found = rows().find((r) => r.getAttribute("data-sh-reorder-row") === id);
    if (!found) throw new Error(`no row ${id}`);
    return found;
  };
  const position = (r: HTMLElement) => (r.style.order === "" ? null : r.style.order);
  return {
    root: container.querySelector("ul") as HTMLElement,
    rerender: (next) => {
      current = { ...current, ...next };
      act(() => root.render(element()));
    },
    unmount,
    row,
    target: (id) => row(id).querySelector(".sh-row__main") as HTMLElement,
    order: () => rows().map((r) => r.getAttribute("data-sh-reorder-row") as string),
    visual: () =>
      rows()
        .map((r, i) => [r, position(r) === null ? i : Number(position(r))] as const)
        .sort((a, b) => a[1] - b[1])
        .map(([r]) => r.getAttribute("data-sh-reorder-row") as string),
    positions: () => rows().map(position),
    grabbed: () =>
      rows()
        .filter((r) => r.getAttribute("data-sh-grabbed") === "true")
        .map((r) => r.getAttribute("data-sh-reorder-row") as string),
  };
}

export function hostPort(extra: HostUiPort = {}, opts?: Parameters<typeof focusableDouble>[0]) {
  const double = focusableDouble(opts);
  const ui: HostUiPort = {
    ...extra,
    focus: { FocusTarget: double.FocusTarget, buttonCodes: BUTTONS, ...extra.focus },
  };
  return { ui, inputs: double.inputs };
}

// Calls a recorded callback of a target inside React's test helper and returns its answer.
export function deliver(inputs: Props, name: string, ...args: unknown[]): unknown {
  const fn = inputs[name] as ((...a: unknown[]) => unknown) | undefined;
  if (!fn) throw new Error(`no ${name}`);
  let out: unknown;
  act(() => {
    out = fn(...args);
  });
  return out;
}

// The own window's timers, recorded and run when the test says.
export function timers(win: Window = window) {
  const waiting = new Map<number, () => void>();
  let next = 1;
  const set = vi.fn((cb: () => void) => {
    waiting.set(next, cb);
    return next++;
  });
  const clear = vi.fn((id: number) => void waiting.delete(id));
  const saved = [win.setTimeout, win.clearTimeout];
  win.setTimeout = set as unknown as typeof win.setTimeout;
  win.clearTimeout = clear as unknown as typeof win.clearTimeout;
  return {
    set,
    clear,
    waiting: () => waiting.size,
    run: () =>
      act(() => {
        const due = [...waiting.values()];
        waiting.clear();
        for (const cb of due) cb();
      }),
    restore: () => {
      [win.setTimeout, win.clearTimeout] = saved as [
        typeof win.setTimeout,
        typeof win.clearTimeout,
      ];
    },
  };
}

// Rows report boxes of the given heights (40 px by default), stacked from the top `gap` apart in
// the order of their visual positions, or in document order without them; with `wide`, rows that
// wide lie side by side from the left instead.
export function boxes(
  heights: Record<string, number> = {},
  layout: { gap?: number; wide?: number } = {},
) {
  const { gap = 0, wide } = layout;
  return vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
    this: Element,
  ) {
    const empty = { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0, x: 0, y: 0 };
    const id = this.getAttribute("data-sh-reorder-row");
    const parent = this.parentElement;
    if (id === null || !parent) return { ...empty, toJSON: () => empty } as DOMRect;
    const rows = Array.from(parent.children).filter((r) => r.hasAttribute("data-sh-reorder-row"));
    const ordered = rows
      .map(
        (r, i) =>
          [
            r,
            (r as HTMLElement).style.order === "" ? i : Number((r as HTMLElement).style.order),
          ] as const,
      )
      .sort((a, b) => a[1] - b[1])
      .map(([r]) => r);
    let at = 0;
    for (const r of ordered) {
      const height = heights[r.getAttribute("data-sh-reorder-row") as string] ?? 40;
      if (r === this) {
        const box = wide
          ? { ...empty, left: at, x: at, right: at + wide, width: wide, bottom: 40, height: 40 }
          : { ...empty, top: at, y: at, bottom: at + height, height, width: 100, right: 100 };
        return { ...box, toJSON: () => box } as DOMRect;
      }
      at += (wide ?? height) + gap;
    }
    return { ...empty, toJSON: () => empty } as DOMRect;
  });
}

export interface PointerInit {
  id?: number;
  kind?: string;
  button?: number;
  buttons?: number;
  x?: number;
  y?: number;
}

// A pointer event (the test DOM has none) with its type, button state, identity and position.
export function pointerEvent(type: string, init: PointerInit = {}): MouseEvent {
  const e = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    button: init.button ?? 0,
    buttons: init.buttons ?? (type === "pointerup" ? 0 : 1),
    clientX: init.x ?? 10,
    clientY: init.y ?? 0,
  });
  Object.defineProperty(e, "pointerId", { value: init.id ?? 1 });
  Object.defineProperty(e, "pointerType", { value: init.kind ?? "touch" });
  return e;
}

export function fire(target: EventTarget, type: string, init: PointerInit = {}): MouseEvent {
  const e = pointerEvent(type, init);
  act(() => {
    target.dispatchEvent(e);
  });
  return e;
}

// A click as the pointer makes it (count 1) or as a key makes it (count 0).
export function clickOn(target: EventTarget, count = 1): MouseEvent {
  const e = new MouseEvent("click", { bubbles: true, cancelable: true, detail: count });
  act(() => {
    target.dispatchEvent(e);
  });
  return e;
}

// Records reads of the global window's sizes and of the global document's roots.
export function globalReads() {
  const reads: string[] = [];
  const spyAll = (target: object, names: string[]) =>
    names.map((name) => {
      const read = Reflect.get(target, name);
      return vi.spyOn(target as Record<string, unknown>, name, "get").mockImplementation(() => {
        reads.push(name);
        return read;
      });
    });
  const spies = [
    ...spyAll(window, ["innerWidth", "innerHeight", "outerWidth", "outerHeight"]),
    ...spyAll(document, ["documentElement", "body"]),
  ];
  return { reads, restore: () => spies.forEach((spy) => spy.mockRestore()) };
}

// A second document and its window, as an embedded page has them.
export function embeddedPage() {
  const iframe = document.createElement("iframe");
  document.body.appendChild(iframe);
  return {
    doc: iframe.contentDocument as Document,
    win: iframe.contentWindow as Window,
    remove: () => iframe.remove(),
  };
}
