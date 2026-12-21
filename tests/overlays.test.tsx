import { act, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as library from "../src";
import type { HostUiPort, ShNavItem } from "../src";
import * as entry from "../src/overlays";
import { ShOverlaySearch, ShSideNav } from "../src/overlays";
import type { ShOverlaySearchProps, ShSideNavProps } from "../src/overlays";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  press,
  readCss,
  render,
  withProvider,
} from "./helpers";
import type { Recorded } from "./helpers";

type PressHandler = (e: ReturnType<typeof press>["event"]) => boolean;

afterEach(() => {
  vi.useRealTimers();
});

function host() {
  const { MockFocusable, calls } = createMockFocusable();
  const moveTo = vi.fn((_: Element) => true);
  const ui: HostUiPort = {
    focus: { FocusTarget: MockFocusable, moveTo, buttonCodes: BUTTON_CODES },
  };
  // The last drawing's stops with the class, in order.
  const stops = (name: string, count: number) =>
    calls.filter((c) => String(c.className).split(" ").includes(name)).splice(-count);
  const pressOn = (stop: Recorded, button: keyof typeof BUTTON_CODES) => {
    let taken = false;
    act(() => {
      taken = (stop.onButtonDown as PressHandler)(press(BUTTON_CODES[button]).event);
    });
    return taken;
  };
  return { ui, moveTo, stops, pressOn };
}

const ITEMS: ShNavItem[] = [
  { id: "lead", label: "Open the editor", group: "lead" },
  { id: "a", label: "Recent", group: "rows" },
  { id: "b", label: "Favourites", group: "rows" },
  { id: "c", label: "Off", group: "rows", disabled: true },
  { id: "p", label: "A plugin's entry", group: "plugins", meta: "2" },
];

function sideNav(props: Partial<ShSideNavProps> = {}) {
  const p = { onPick: vi.fn(), onClose: vi.fn(), ...props };
  return {
    p,
    element: <ShSideNav label="Shelves" items={ITEMS} headings={{ plugins: "Plugins" }} {...p} />,
  };
}

const label = (el: Element | undefined) => el?.querySelector(".sh-nav-item__label")?.textContent;
const lastFocused = (moveTo: ReturnType<typeof host>["moveTo"]) => label(moveTo.mock.lastCall?.[0]);

describe("Overlays entry", () => {
  it("offers its pieces apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual(["ShOverlaySearch", "ShSideNav"]);
    for (const name of Object.keys(entry)) expect(name in library, name).toBe(false);
  });

  it("styles them in the library's scope only", () => {
    const base = readCss("base.css");
    for (const name of [".sh-side-nav {", ".sh-side-nav__heading {", ".sh-overlay-search {"])
      expect(base).toContain(`:where([data-sh-plugin]) ${name}`);
    expect(base).toContain(":where([data-sh-plugin]) button.sh-choice {");
  });
});

describe("Side nav", () => {
  it("opens with the focus on the current item, drawn as selected", () => {
    const h = host();
    const { container } = render(withProvider(sideNav({ current: "b" }).element, h.ui));
    expect(lastFocused(h.moveTo)).toBe("Favourites");
    const current = container.querySelector("[aria-current='true']");
    expect(label(current ?? undefined)).toBe("Favourites");
    expect(container.querySelector("[role='menu']")?.getAttribute("aria-label")).toBe("Shelves");
  });

  it("opens on the chosen item, else on the first one", () => {
    const h = host();
    render(withProvider(sideNav({ current: "b", opensOn: "a" }).element, h.ui));
    expect(lastFocused(h.moveTo)).toBe("Recent");
    const other = host();
    render(withProvider(sideNav({ opensOn: "gone" }).element, other.ui));
    expect(lastFocused(other.moveTo)).toBe("Open the editor");
  });

  it("moves up and down itself, past disabled items and around the ends", () => {
    const h = host();
    render(withProvider(sideNav().element, h.ui));
    const [lead, , b, , p] = h.stops("sh-nav-item", 5);
    expect(h.pressOn(b, "DIR_DOWN")).toBe(true);
    expect(lastFocused(h.moveTo)).toBe("A plugin's entry");
    h.pressOn(p, "DIR_DOWN");
    expect(lastFocused(h.moveTo)).toBe("Open the editor");
    h.pressOn(lead, "DIR_UP");
    expect(lastFocused(h.moveTo)).toBe("A plugin's entry");
  });

  it("picks the item A is pressed on at once, and nothing on a disabled one", () => {
    const h = host();
    const { p, element } = sideNav({ onActivity: vi.fn() });
    render(withProvider(element, h.ui));
    const [, , b, off] = h.stops("sh-nav-item", 5);
    expect(h.pressOn(b, "OK")).toBe(true);
    expect(p.onPick).toHaveBeenCalledWith("b");
    expect(h.pressOn(off, "OK")).toBe(true);
    expect(p.onPick).toHaveBeenCalledTimes(1);
    expect(p.onActivity).toHaveBeenCalledTimes(2);
  });

  it("closes by B and by the direction away from its edge", () => {
    const h = host();
    const start = sideNav({ onActivity: vi.fn() });
    render(withProvider(start.element, h.ui));
    const [lead] = h.stops("sh-nav-item", 5);
    expect(h.pressOn(lead, "DIR_LEFT")).toBe(false);
    expect(h.pressOn(lead, "DIR_RIGHT")).toBe(true);
    expect(h.pressOn(lead, "CANCEL")).toBe(true);
    expect(start.p.onClose).toHaveBeenCalledTimes(2);
    expect(start.p.onActivity).toHaveBeenCalledTimes(3);
    const other = host();
    const end = sideNav({ side: "end" });
    const { container } = render(withProvider(end.element, other.ui));
    expect(container.querySelector(".sh-side-nav")?.getAttribute("data-sh-side")).toBe("end");
    const [first] = other.stops("sh-nav-item", 5);
    expect(other.pressOn(first, "DIR_RIGHT")).toBe(false);
    expect(other.pressOn(first, "DIR_LEFT")).toBe(true);
  });

  it("picks the activated item and closes by a pointer outside the column", () => {
    const { p, element } = sideNav();
    const { container } = render(withProvider(element));
    click(container.querySelectorAll(".sh-nav-item")[2]);
    expect(p.onPick).toHaveBeenCalledWith("b");
    click(container.querySelector(".sh-side-nav__column"));
    expect(p.onClose).not.toHaveBeenCalled();
    click(container.querySelector(".sh-side-nav"));
    expect(p.onClose).toHaveBeenCalledTimes(1);
  });

  it("starts a group by its heading, or by a line when it has none", () => {
    const { container } = render(withProvider(sideNav().element));
    const column = container.querySelector(".sh-side-nav__column") as HTMLElement;
    const parts = [...column.children].map((el) =>
      el.classList.contains("sh-nav-item") ? "item" : el.textContent || "line",
    );
    expect(parts).toEqual(["item", "line", "item", "item", "item", "Plugins", "item"]);
    expect(container.querySelector(".sh-nav-item__meta")?.textContent).toBe("2");
  });

  it("tells which item takes and loses the focus", () => {
    const onItemFocus = vi.fn();
    const onItemBlur = vi.fn();
    const { container } = render(withProvider(sideNav({ onItemFocus, onItemBlur }).element));
    const items = container.querySelectorAll<HTMLElement>(".sh-nav-item");
    act(() => items[1].focus());
    act(() => items[2].focus());
    expect(onItemFocus.mock.calls).toEqual([["lead"], ["a"], ["b"]]);
    expect(onItemBlur.mock.calls).toEqual([["lead"], ["a"]]);
  });

  it("tells the item the client's gamepad focus reaches through the host, and not the DOM's", () => {
    const onItemFocus = vi.fn();
    const onItemBlur = vi.fn();
    const h = host();
    render(withProvider(sideNav({ onItemFocus, onItemBlur }).element, h.ui));
    const [, a, b] = h.stops("sh-nav-item", 5);
    expect(a.onFocus).toBeUndefined();
    act(() => (a.onGamepadFocus as () => void)());
    act(() => (a.onGamepadBlur as () => void)());
    act(() => (b.onGamepadFocus as () => void)());
    expect(onItemFocus.mock.calls).toEqual([["a"], ["b"]]);
    expect(onItemBlur.mock.calls).toEqual([["a"]]);
  });

  it("moves the focus by the arrow keys and picks by Enter without a host", () => {
    const onPick = vi.fn();
    const { container } = render(withProvider(sideNav({ onPick }).element));
    const items = container.querySelectorAll<HTMLElement>(".sh-nav-item");
    expect(document.activeElement).toBe(items[0]);
    key(items[0], "ArrowUp");
    expect(document.activeElement).toBe(items[4]);
    key(items[4], "Enter");
    expect(onPick.mock.calls).toEqual([["p"]]);
  });

  it("asks for the focus again for a second after it opens, until the user presses", () => {
    vi.useFakeTimers();
    const h = host();
    render(withProvider(sideNav({ current: "a" }).element, h.ui));
    const asked = () => h.moveTo.mock.calls.length;
    expect(asked()).toBe(1);
    act(() => vi.advanceTimersByTime(300));
    expect(asked()).toBe(3);
    const [, a] = h.stops("sh-nav-item", 5);
    h.pressOn(a, "DIR_DOWN");
    act(() => vi.advanceTimersByTime(2000));
    expect(asked()).toBe(4);
    expect(lastFocused(h.moveTo)).toBe("Favourites");
  });

  it("asks nothing after it closed", () => {
    vi.useFakeTimers();
    const h = host();
    const { unmount } = render(withProvider(sideNav().element, h.ui));
    unmount();
    act(() => vi.advanceTimersByTime(2000));
    expect(h.moveTo).toHaveBeenCalledTimes(1);
  });
});

const RESULTS = [
  { id: "1", label: "Starfall Drift" },
  { id: "2", label: "Starfall Drift II", detail: "Sequel" },
];

function Search(props: Partial<ShOverlaySearchProps> & { first?: string }) {
  const [value, setValue] = useState(props.first ?? "");
  return (
    <ShOverlaySearch
      label="Search"
      value={value}
      onChange={setValue}
      onClose={() => undefined}
      {...props}
    />
  );
}

const typeIn = (container: HTMLElement, text: string) => {
  const input = container.querySelector("input") as HTMLInputElement;
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  act(() => {
    setter?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  return input;
};

describe("Overlay search", () => {
  it("opens with the focus in its field and hands the input to the plugin", () => {
    const h = host();
    const undo = vi.fn();
    const onOpen = vi.fn(() => undo);
    const { container, unmount } = render(withProvider(<Search onOpen={onOpen} />, h.ui));
    const input = container.querySelector("input");
    expect(h.moveTo).toHaveBeenLastCalledWith(input);
    expect(onOpen).toHaveBeenCalledWith(input);
    unmount();
    expect(undo).toHaveBeenCalledTimes(1);
  });

  it("searches a while after the last change once the text is long enough", () => {
    vi.useFakeTimers();
    const onSearch = vi.fn();
    const { container } = render(
      withProvider(<Search onSearch={onSearch} searchAfter={2000} minLength={3} />),
    );
    typeIn(container, "st");
    act(() => vi.advanceTimersByTime(3000));
    expect(onSearch).not.toHaveBeenCalled();
    typeIn(container, "sta");
    act(() => vi.advanceTimersByTime(1500));
    typeIn(container, "star");
    act(() => vi.advanceTimersByTime(1999));
    expect(onSearch).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onSearch.mock.calls).toEqual([["star"]]);
  });

  it("searches on Enter at once, in place of the delay", () => {
    vi.useFakeTimers();
    const onSearch = vi.fn();
    const { container } = render(withProvider(<Search onSearch={onSearch} searchAfter={2000} />));
    const input = typeIn(container, "star");
    key(input, "Enter");
    act(() => vi.advanceTimersByTime(5000));
    expect(onSearch.mock.calls).toEqual([["star"]]);
  });

  it("searches on Enter alone without a delay, never for blank text", () => {
    vi.useFakeTimers();
    const onSearch = vi.fn();
    const { container } = render(withProvider(<Search onSearch={onSearch} />));
    const input = typeIn(container, "  ");
    key(input, "Enter");
    typeIn(container, "x");
    act(() => vi.advanceTimersByTime(5000));
    expect(onSearch).not.toHaveBeenCalled();
    key(input, "Enter");
    expect(onSearch.mock.calls).toEqual([["x"]]);
  });

  it("moves between the field and the results, around the ends, and picks one", () => {
    const h = host();
    const onPick = vi.fn();
    const { container } = render(
      withProvider(
        <Search first="star" results={RESULTS} onPick={onPick} resultsLabel="Results" />,
        h.ui,
      ),
    );
    const input = container.querySelector("input");
    const [field] = h.stops("sh-overlay-search__field", 1);
    const [one, two] = h.stops("sh-choice", 2);
    const results = container.querySelectorAll(".sh-choice");
    expect(h.pressOn(field, "DIR_DOWN")).toBe(true);
    expect(h.moveTo).toHaveBeenLastCalledWith(results[0]);
    h.pressOn(one, "DIR_UP");
    expect(h.moveTo).toHaveBeenLastCalledWith(input);
    h.pressOn(two, "DIR_DOWN");
    expect(h.moveTo).toHaveBeenLastCalledWith(input);
    h.pressOn(field, "DIR_UP");
    expect(h.moveTo).toHaveBeenLastCalledWith(results[1]);
    expect(container.querySelector("[role='listbox']")?.getAttribute("aria-label")).toBe("Results");
    expect(results[1].querySelector(".sh-choice__desc")?.textContent).toBe("Sequel");
    click(results[1]);
    expect(onPick).toHaveBeenCalledWith("2");
  });

  it("picks the result A is pressed on at once, and leaves A in the field to the field", () => {
    const h = host();
    const onPick = vi.fn();
    render(withProvider(<Search first="star" results={RESULTS} onPick={onPick} />, h.ui));
    const [field] = h.stops("sh-overlay-search__field", 1);
    const [one] = h.stops("sh-choice", 2);
    expect(h.pressOn(one, "OK")).toBe(true);
    expect(onPick.mock.calls).toEqual([["1"]]);
    expect(h.pressOn(field, "OK")).toBe(false);
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it("closes by B and by the buttons the plugin adds", () => {
    const h = host();
    const onClose = vi.fn();
    render(withProvider(<Search onClose={onClose} closeOn={["BUMPER_LEFT"]} />, h.ui));
    const [field] = h.stops("sh-overlay-search__field", 1);
    expect(h.pressOn(field, "BUMPER_RIGHT")).toBe(false);
    expect(h.pressOn(field, "BUMPER_LEFT")).toBe(true);
    expect(h.pressOn(field, "CANCEL")).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("lists nothing without results", () => {
    const { container } = render(withProvider(<Search first="star" results={[]} />));
    expect(container.querySelector("[role='listbox']")).toBeNull();
  });

  it("takes the plugin's class on its layer, as the side nav does", () => {
    const search = render(withProvider(<Search className="mine" />));
    expect(search.container.querySelector(".sh-overlay-search.mine")).not.toBeNull();
    const side = render(withProvider(sideNav({ className: "mine" }).element));
    expect(side.container.querySelector(".sh-side-nav.mine")).not.toBeNull();
  });
});
