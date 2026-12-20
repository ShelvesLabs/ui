import { act } from "react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShButton, ShButtonSet, ShProvider, ShQamHeader, ShSection, ShToggleRow } from "../src";
import { BUTTON_CODES, createMockFocusable, readCss, render } from "./helpers";

const noop = () => undefined;

// Stand-in for the browser's layout at the client's sizes: a button is as wide as its label, about
// 8 px a character at 16 px (6.5 at 13 px), and its padding, and at least the action width; a set
// has the room of the closest `data-room` around it, and is a flex box unless the stylesheet is
// missing (`data-unstyled`).
const SIZES = {
  native: { action: 160, pad: 24, char: 8, gap: 10, wide: 16 },
  compact: { action: 120, pad: 12, char: 6.5, gap: 8, wide: 12 },
};
const sizes = (el: Element) =>
  SIZES[
    el.closest("[data-sh-density]")?.getAttribute("data-sh-density") === "compact"
      ? "compact"
      : "native"
  ];

const own = {
  clientWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth"),
  offsetWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetWidth"),
};

function restore(name: keyof typeof own) {
  const descriptor = own[name];
  if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
  else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
}

// The size observer of a set's window, fired by hand.
class FakeObserver {
  static all: FakeObserver[] = [];
  targets: Element[] = [];
  constructor(readonly callback: () => void) {
    FakeObserver.all.push(this);
  }
  observe(target: Element) {
    this.targets.push(target);
  }
  disconnect() {
    this.targets = [];
  }
}

const resized = () =>
  act(() => {
    for (const observer of FakeObserver.all) if (observer.targets.length) observer.callback();
  });

beforeEach(() => {
  FakeObserver.all = [];
  (window as unknown as Record<string, unknown>).ResizeObserver = FakeObserver;
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get(this: HTMLElement) {
      return Number(this.closest("[data-room]")?.getAttribute("data-room") ?? 0);
    },
  });
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", {
    configurable: true,
    get(this: HTMLElement) {
      const s = sizes(this);
      return Math.max(s.action, (this.textContent ?? "").length * s.char + 2 * s.pad);
    },
  });
  const computed = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((el, pseudo) => {
    if (!el.matches(".sh-btn-set")) return computed(el, pseudo);
    const s = sizes(el);
    const gap = el.getAttribute("data-sh-gap") === "wide" ? s.wide : s.gap;
    const display = el.closest("[data-unstyled]") ? "block" : "flex";
    const tokens: Record<string, string> = {
      "--sh-btn-pad-x": `${s.pad}px`,
      "--sh-action-min-w": `${s.action}px`,
    };
    return {
      display,
      columnGap: `${gap}px`,
      getPropertyValue: (name: string) => tokens[name] ?? "",
    } as unknown as CSSStyleDeclaration;
  });
});

afterEach(() => {
  delete (window as unknown as Record<string, unknown>).ResizeObserver;
  restore("clientWidth");
  restore("offsetWidth");
  vi.restoreAllMocks();
});

function draw(children: ReactNode, room: number, density?: "compact") {
  const { MockFocusable, calls } = createMockFocusable();
  const view = render(
    <ShProvider
      pluginId="test-plugin"
      surface="qam"
      density={density}
      ui={{ focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } }}
    >
      <div data-room={room}>{children}</div>
    </ShProvider>,
  );
  const sets = () => Array.from(view.container.querySelectorAll<HTMLElement>(".sh-btn-set"));
  const roomOf = view.container.querySelector("[data-room]") as HTMLElement;
  return { ...view, calls, sets, roomOf };
}

const flows = (sets: HTMLElement[]) =>
  sets.map((set) => [set.getAttribute("data-flow"), set.getAttribute("data-layout")].join(" "));

const pair = (fill = true) => (
  <ShButtonSet fill={fill}>
    <ShButton onActivate={noop}>Adicionar uma nota</ShButton>
    <ShButton onActivate={noop}>Apagar as notas</ShButton>
  </ShButtonSet>
);

describe("Button set layout", () => {
  it("keeps the buttons in one row, moving with left and right, where they fit side by side", () => {
    // A 420 px column inside its side insets: two of the action width and the gap need 330.
    const { sets } = draw(
      <ShButtonSet fill>
        <ShButton onActivate={noop}>Add a note</ShButton>
        <ShButton onActivate={noop}>Clear notes</ShButton>
      </ShButtonSet>,
      388,
    );
    expect(sets()[0].hasAttribute("data-sh-stacked")).toBe(false);
    expect(flows(sets())).toEqual(["row row"]);
  });

  it("stacks them at its width, moving with up and down, where they do not fit", () => {
    // The Quick Access panel inside its side insets, with the labels of the defect's panel.
    const { sets } = draw(pair(), 308);
    expect(sets()[0].getAttribute("data-sh-stacked")).toBe("true");
    expect(flows(sets())).toEqual(["column column"]);
    const base = readCss("base.css");
    expect(base).toMatch(
      /\.sh-btn-set\[data-sh-stacked="true"\] \{ flex-direction: column; align-items: stretch; \}/,
    );
    expect(base).toMatch(/\.sh-btn-set \{ display: flex; align-items: center;/);
    expect(base).not.toMatch(/\.sh-btn-set \{[^}]*flex-wrap/);
  });

  it("measures each button at its own width, and the widest one when they share the width", () => {
    const base = readCss("base.css");
    expect(base).toMatch(
      /\.sh-btn-set\[data-sh-measure\] > \* \{ flex: none; width: max-content; align-self: flex-start; \}/,
    );
    // Later than the rule that shares the width, so it wins while measuring.
    expect(base).toMatch(
      /\.sh-btn-set\[data-sh-fill="true"\] > :is\(\.sh-btn, \.sh-member-button\) \{ flex: 1 1 0; \}[\s\S]*\.sh-btn-set\[data-sh-measure\] > :is\(\.sh-btn, \.sh-member-button\) \{ flex: none; \}/,
    );
    const set = (fill: boolean) => (
      <ShButtonSet fill={fill}>
        <ShButton onActivate={noop}>Save</ShButton>
        <ShButton onActivate={noop}>Save and close the editor</ShButton>
      </ShButtonSet>
    );
    // 160 and 248 px side by side need 418; sharing the width, two of 248 need 506.
    const { sets } = draw(
      <>
        {set(false)}
        {set(true)}
      </>,
      420,
    );
    expect(flows(sets())).toEqual(["row row", "column column"]);
    expect(sets().every((s) => !s.hasAttribute("data-sh-measure"))).toBe(true);
  });

  it("follows a width that changes, from the Quick Access panel to a wider column and back", () => {
    const { sets, roomOf, unmount } = draw(pair(), 308);
    expect(flows(sets())).toEqual(["column column"]);
    expect(FakeObserver.all).toHaveLength(1);
    expect(FakeObserver.all[0].targets).toEqual(sets());
    roomOf.setAttribute("data-room", "420");
    resized();
    expect(flows(sets())).toEqual(["row row"]);
    expect(sets()[0].hasAttribute("data-sh-stacked")).toBe(false);
    roomOf.setAttribute("data-room", "308");
    resized();
    expect(flows(sets())).toEqual(["column column"]);
    unmount();
    expect(FakeObserver.all[0].targets).toEqual([]);
  });

  it("chooses only once the library's stylesheet is in the set's document", () => {
    const { sets, roomOf } = draw(<div data-unstyled="">{pair()}</div>, 308);
    expect(flows(sets())).toEqual(["row row"]);
    roomOf.querySelector("[data-unstyled]")?.removeAttribute("data-unstyled");
    resized();
    expect(flows(sets())).toEqual(["column column"]);
  });

  it("puts the pair side by side in a compact panel, and follows a density that changes", () => {
    const compact = draw(pair(), 316, "compact");
    expect(flows(compact.sets())).toEqual(["row row"]);
    const live = draw(pair(), 316);
    expect(flows(live.sets())).toEqual(["column column"]);
    live.roomOf.setAttribute("data-sh-density", "compact");
    resized();
    expect(flows(live.sets())).toEqual(["row row"]);
  });

  it("keeps a compact pair in a row by narrowing the padding, where only that makes it fit", () => {
    // The pair in the Mac's 300 px compact panel: 290 px at full padding against 276 of room.
    const compact = draw(pair(), 276, "compact");
    const [set] = compact.sets();
    expect(flows([set])).toEqual(["row row"]);
    expect(set.style.getPropertyValue("--sh-btn-pad-x")).toBe("8px");
    const native = draw(pair(), 276);
    expect(flows(native.sets())).toEqual(["column column"]);
    expect(native.sets()[0].style.getPropertyValue("--sh-btn-pad-x")).toBe("");
  });

  it("stacks a compact pair when even no padding fits, and gives the padding back with room", () => {
    const { sets, roomOf } = draw(pair(), 230, "compact");
    expect(flows(sets())).toEqual(["column column"]);
    expect(sets()[0].style.getPropertyValue("--sh-btn-pad-x")).toBe("");
    roomOf.setAttribute("data-room", "276");
    resized();
    expect(flows(sets())).toEqual(["row row"]);
    expect(sets()[0].style.getPropertyValue("--sh-btn-pad-x")).toBe("8px");
    roomOf.setAttribute("data-room", "420");
    resized();
    expect(flows(sets())).toEqual(["row row"]);
    expect(sets()[0].style.getPropertyValue("--sh-btn-pad-x")).toBe("");
  });

  it("stacks three buttons that do not fit and keeps three that do in a row", () => {
    const three = (gap?: "wide") => (
      <ShButtonSet gap={gap}>
        <ShButton onActivate={noop}>Back</ShButton>
        <ShButton onActivate={noop}>Skip</ShButton>
        <ShButton onActivate={noop}>Next</ShButton>
      </ShButtonSet>
    );
    // Three of 160 need 500 with the normal gap and 512 with the wide one.
    const page = draw(
      <>
        {three()}
        {three("wide")}
      </>,
      505,
    );
    expect(flows(page.sets())).toEqual(["row row", "column column"]);
    const panel = draw(three(), 308);
    const [set] = panel.sets();
    expect(flows([set])).toEqual(["column column"]);
    expect(Array.from(set.querySelectorAll(".sh-btn"), (b) => b.parentElement)).toEqual([
      set,
      set,
      set,
    ]);
  });

  it("leaves a single button as it is and draws the template's panel as before", () => {
    const { container, calls, sets } = draw(
      <>
        <ShButtonSet>
          <ShButton onActivate={noop}>Add</ShButton>
        </ShButtonSet>
        <ShQamHeader title="My Plugin" />
        <ShSection note="Edit src/index.tsx to make this panel yours.">
          <ShToggleRow label="Enabled" checked onChange={noop} />
          <ShButton onActivate={noop}>Say hello</ShButton>
        </ShSection>
      </>,
      308,
    );
    expect(flows(sets())).toEqual(["row row"]);
    const hello = Array.from(container.querySelectorAll(".sh-btn")).find(
      (b) => b.textContent === "Say hello",
    );
    expect(hello?.parentElement?.classList.contains("sh-section")).toBe(true);
    expect(hello?.closest(".sh-btn-set")).toBeNull();
    const template = calls.filter((c) => !String(c.className).includes("sh-btn-set"));
    expect(template.map((c) => c["flow-children"]).filter(Boolean)).toEqual([]);
    expect(FakeObserver.all).toHaveLength(1);
    expect(container.querySelectorAll("[data-sh-stacked], [data-sh-measure]")).toHaveLength(0);
  });
});
