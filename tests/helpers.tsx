import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Component, act, forwardRef } from "react";
import type { ReactElement, ReactNode, Ref } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, onTestFinished, vi } from "vitest";
import { ShProvider } from "../src";
import type { HostUiPort } from "../src";

const mounted: Array<() => void> = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.();
});

// react-dom is used by the tests only; the library never imports it.
export function render(element: ReactElement) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => root.render(element));
  const unmount = () => {
    act(() => root.unmount());
    container.remove();
  };
  mounted.push(unmount);
  return {
    container,
    rerender: (next: ReactElement) => act(() => root.render(next)),
    unmount: () => {
      const index = mounted.indexOf(unmount);
      if (index >= 0) mounted.splice(index, 1);
      unmount();
    },
  };
}

// A second document, as the main window's is to a Quick Access panel's: a container to draw a
// portal into, or to show an element in with a root of its own.
export function otherDocument() {
  const doc = document.implementation.createHTMLDocument("main");
  const container = doc.createElement("div");
  doc.body.appendChild(container);
  let root: ReturnType<typeof createRoot> | undefined;
  mounted.push(() => act(() => root?.unmount()));
  return {
    doc,
    container,
    show: (element: ReactElement) => {
      root ??= createRoot(container);
      act(() => root?.render(element));
    },
    close: () => act(() => root?.render(null)),
  };
}

// The texts of the library's stylesheet elements in `doc`.
export const stylesIn = (doc: Document) =>
  Array.from(doc.querySelectorAll("style[data-sh-styles^='sh-ui@']"), (el) => el.textContent);

export function withProvider(children: ReactNode, ui?: HostUiPort) {
  return (
    <ShProvider pluginId="test-plugin" ui={ui}>
      {children}
    </ShProvider>
  );
}

export function click(el: Element | null) {
  if (!el) throw new Error("element not found");
  act(() => {
    (el as HTMLElement).click();
  });
}

// Dispatches a key-down event on `el` and returns it, so a test can read `defaultPrevented`.
export function key(el: Element | null, keyName: string, init: KeyboardEventInit = {}) {
  if (!el) throw new Error("element not found");
  const event = new KeyboardEvent("keydown", {
    key: keyName,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  act(() => {
    el.dispatchEvent(event);
  });
  return event;
}

export function pointer(el: Element | null, type: string, init: MouseEventInit = {}) {
  if (!el) throw new Error("element not found");
  act(() => {
    el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...init }));
  });
}

export type Recorded = Record<string, unknown>;

// React logs every error a boundary catches; a test that throws on purpose keeps the log clean.
export function silenced() {
  const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
  onTestFinished(() => errors.mockRestore());
}

// The caller's own error boundary, showing the message of what it caught.
export class Caught extends Component<{ children: ReactNode }, { caught: string | null }> {
  state = { caught: null };

  static getDerivedStateFromError(error: Error) {
    return { caught: error.message };
  }

  render() {
    return this.state.caught ? <p data-caught={this.state.caught} /> : this.props.children;
  }
}

export const caughtIn = (container: Element) =>
  container.querySelector("[data-caught]")?.getAttribute("data-caught");

// How Steam's focus target lays out its children: by its flow prop when that says `row` or
// `column`, else by its element's style, where a flex row is a row, a grid lets left and right move
// between its columns and everything else is a column. The double reads only the inline style.
export function clientLayout(flow: unknown, style: unknown): "row" | "column" | "grid" {
  if (flow === "row" || flow === "column") return flow;
  const s = (style ?? {}) as { display?: string; flexDirection?: string };
  if (s.display === "grid") return "grid";
  return s.display === "flex" && !s.flexDirection?.startsWith("column") ? "row" : "column";
}

// Stand-in for Steam's focus target: records its props and renders a div with its layout. It
// forwards its reference as the client's does, which React 18 needs to hand it on.
export function createMockFocusable() {
  const calls: Recorded[] = [];
  const MockFocusable = forwardRef(function MockFocusable(
    props: Recorded,
    ref: Ref<HTMLDivElement>,
  ) {
    calls.push(ref ? { ...props, ref } : props);
    const {
      focusClassName,
      focusWithinClassName,
      onActivate,
      "flow-children": flow,
      onGamepadDirection: _g,
      onButtonDown: _b,
      onButtonUp: _u,
      onSecondaryButton: _s,
      onOptionsButton: _o,
      onCancelButton: _c,
      onSecondaryActionDescription: _sd,
      onOptionsActionDescription: _od,
      onMenuActionDescription: _md,
      onOKButton: _ok,
      onOKActionDescription: _okd,
      onCancelActionDescription: _cd,
      actionDescriptionMap: _map,
      onMoveUp: _up,
      onMoveDown: _down,
      onGamepadFocus: _gf,
      onGamepadBlur: _gbl,
      children,
      ...rest
    } = props;
    return (
      <div
        {...(rest as Record<string, unknown>)}
        data-focus-class={focusClassName as string}
        data-focus-within-class={focusWithinClassName as string | undefined}
        data-flow={flow as string | undefined}
        data-layout={clientLayout(flow, rest.style)}
        ref={ref}
        onClick={onActivate as (() => void) | undefined}
      >
        {children as ReactNode}
      </div>
    );
  });
  return { MockFocusable, calls };
}

export interface PressEvent {
  detail: { button: number };
  stopPropagation: () => void;
}

// A press through the host focus target, with a spy on its propagation-stopping method.
export function press(button: number): { event: PressEvent; stop: () => void } {
  const stop = vi.fn();
  return { event: { detail: { button }, stopPropagation: stop }, stop };
}

// The client's numbers for the controls the library reads, under the contract's names.
export const BUTTON_CODES = {
  OK: 1,
  CANCEL: 2,
  SECONDARY: 3,
  OPTIONS: 4,
  DIR_UP: 9,
  DIR_DOWN: 10,
  DIR_LEFT: 11,
  DIR_RIGHT: 12,
  BUMPER_LEFT: 5,
  BUMPER_RIGHT: 6,
  TRIGGER_LEFT: 7,
  TRIGGER_RIGHT: 8,
  SELECT: 13,
  START: 14,
};

// React 18's development build listens for errors on the window around each event it hands a
// handler, and needs that listener to work.
export const reactErrorListener = (type: string, listener: unknown) =>
  type === "error" && typeof listener === "function" && listener.name === "handleWindowError";

// Records every listener added to the document or the window from now on. React itself listens
// for selection changes on the document of a root, which is not the library's doing.
export function recordListeners() {
  const added: string[] = [];
  const spies = [document, window].map((target) => {
    const add = target.addEventListener;
    return vi
      .spyOn(target, "addEventListener")
      .mockImplementation((...args: Parameters<EventTarget["addEventListener"]>) => {
        const [type, listener] = args;
        if (reactErrorListener(type, listener)) add.apply(target, args as Parameters<typeof add>);
        else if (type !== "selectionchange") added.push(type);
      });
  });
  return {
    added,
    restore: () => {
      for (const spy of spies) spy.mockRestore();
    },
  };
}

export function readCss(name: string): string {
  return readFileSync(resolve(process.cwd(), "css", name), "utf8");
}
