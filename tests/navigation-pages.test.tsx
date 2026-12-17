import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import {
  ShArtBox,
  ShGroupTile,
  ShNavList,
  ShPageShell,
  ShPillTabs,
  ShShelf,
  ShTile,
  ShTileGrid,
} from "../src";
import {
  click,
  createMockFocusable,
  readCss,
  recordListeners,
  render,
  withProvider,
} from "./helpers";

const noop = () => undefined;
const THREE = [
  { id: "a", label: "A" },
  { id: "b", label: "B" },
  { id: "c", label: "C" },
];

describe("Navigation lists", () => {
  const items = [
    { id: "general", label: "General" },
    { id: "display", label: "Display" },
    { id: "network", label: "Network", group: "system" },
    { id: "storage", label: "Storage", group: "system", disabled: true },
  ];

  it("splits groups by a line; a disabled item is a stop that reports nothing", () => {
    const onSelect = vi.fn();
    const { container } = render(
      withProvider(
        <ShNavList ariaLabel="Settings" items={items} selected="general" onSelect={onSelect} />,
      ),
    );
    const list = container.querySelector("[role='tablist']") as HTMLElement;
    const parts = Array.from(list.children, (c) =>
      c.classList.contains("sh-nav-list__line") ? "|" : c.textContent,
    );
    expect(parts).toEqual(["General", "Display", "|", "Network", "Storage"]);
    const line = list.querySelector(".sh-nav-list__line") as HTMLElement;
    expect(line.getAttribute("aria-hidden")).toBe("true");
    expect(line.querySelector(".sh-hairline")).not.toBeNull();
    const storage = list.querySelectorAll<HTMLElement>("[role='tab']")[3];
    expect(storage.getAttribute("aria-disabled")).toBe("true");
    click(storage);
    expect(onSelect).not.toHaveBeenCalled();
    click(list.querySelectorAll<HTMLElement>("[role='tab']")[2]);
    expect(onSelect).toHaveBeenCalledWith("network");
  });
});

describe("Pill tabs", () => {
  it("draws a count in gray inside its tab and the bumpers' marks at the ends", () => {
    const { container } = render(
      withProvider(
        <ShPillTabs
          ariaLabel="Sources"
          bumperMarks
          active="installed"
          onChange={noop}
          tabs={[
            { id: "installed", label: "Installed", count: 4 },
            { id: "updates", label: "Updates", count: 0 },
          ]}
        />,
      ),
    );
    const strip = container.querySelector("[role='tablist']") as HTMLElement;
    const [installed, updates] = Array.from(strip.querySelectorAll("[role='tab']"));
    expect(installed.querySelector(".sh-count")?.textContent).toBe("4");
    expect(updates.querySelector(".sh-count")).toBeNull();
    const marks = Array.from(strip.children).filter((c) => c.classList.contains("sh-mark"));
    expect(marks).toHaveLength(2);
    expect(strip.firstElementChild).toBe(marks[0]);
    expect(strip.lastElementChild).toBe(marks[1]);
    expect(marks.every((m) => m.getAttribute("aria-hidden") === "true")).toBe(true);
    const plain = render(
      withProvider(
        <ShPillTabs ariaLabel="Tabs" active="a" onChange={noop} tabs={[{ id: "a", label: "A" }]} />,
      ),
    ).container;
    expect(plain.querySelector(".sh-mark")).toBeNull();
  });

  it("keeps the tabs in a list of their own between the marks", () => {
    const { container } = render(
      withProvider(<ShPillTabs bumperMarks active="a" onChange={noop} tabs={THREE} />),
    );
    const strip = container.querySelector("[role='tablist']") as HTMLElement;
    const list = strip.querySelector(":scope > .sh-pill-tabs__list") as HTMLElement;
    expect(list.querySelectorAll(":scope > [role='tab']")).toHaveLength(3);
    expect(strip.children).toHaveLength(3);
  });

  it("keeps a page's tabs on one line, scrolling sideways, and lets a dialog's wrap", () => {
    const css = readCss("base.css");
    expect(css).toMatch(/\.sh-pill-tabs \{[^}]*flex-wrap: nowrap;/);
    expect(css).toMatch(/\.sh-pill-tabs__list \{[^}]*flex-wrap: wrap;/);
    expect(css).toMatch(
      /\.sh-page__tabs \.sh-pill-tabs__list \{[^}]*flex-wrap: nowrap;[^}]*overflow-x: auto;/,
    );
  });

  it("scrolls its list just enough to show the selected tab", () => {
    const view = (active: string) =>
      withProvider(<ShPillTabs active={active} onChange={noop} tabs={THREE} />);
    const { container, rerender } = render(view("a"));
    const list = container.querySelector(".sh-pill-tabs__list") as HTMLElement;
    const last = list.querySelectorAll("[role='tab']")[2] as HTMLElement;
    Object.defineProperty(list, "clientWidth", { value: 300 });
    Object.defineProperty(list, "scrollLeft", { value: 0, writable: true });
    Object.defineProperty(last, "offsetLeft", { value: 500 });
    Object.defineProperty(last, "offsetWidth", { value: 100 });
    rerender(view("c"));
    expect(list.scrollLeft).toBe(300);
    rerender(view("a"));
    expect(list.scrollLeft).toBe(0);
  });

  it("scrolls to the selected tab in a window other than the library's", () => {
    const frame = document.body.appendChild(document.createElement("iframe"));
    const other = frame.contentDocument as Document;
    const container = other.body.appendChild(other.createElement("div"));
    const root = createRoot(container);
    const view = (active: string) =>
      withProvider(<ShPillTabs active={active} onChange={noop} tabs={THREE} />);
    act(() => root.render(view("a")));
    const list = container.querySelector(".sh-pill-tabs__list") as HTMLElement;
    const last = list.querySelectorAll("[role='tab']")[2] as HTMLElement;
    expect(last).not.toBeInstanceOf(HTMLElement);
    Object.defineProperty(list, "clientWidth", { value: 300 });
    Object.defineProperty(list, "scrollLeft", { value: 0, writable: true });
    Object.defineProperty(last, "offsetLeft", { value: 500 });
    Object.defineProperty(last, "offsetWidth", { value: 100 });
    act(() => root.render(view("c")));
    expect(list.scrollLeft).toBe(300);
    act(() => root.unmount());
    frame.remove();
  });

  it("shows the selected tab again once the strip is laid out, as when it shows after being hidden", () => {
    const laidOut: (() => void)[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(tell: () => void) {
          laidOut.push(tell);
        }
        observe() {}
        disconnect() {}
      },
    );
    const view = (tabs: typeof THREE, active: string) =>
      withProvider(<ShPillTabs active={active} onChange={noop} tabs={tabs} />);
    const { container, rerender } = render(view(THREE.slice(0, 2), "c"));
    const list = container.querySelector(".sh-pill-tabs__list") as HTMLElement;
    Object.defineProperty(list, "scrollLeft", { value: 0, writable: true });
    rerender(view(THREE, "c"));
    const last = list.querySelectorAll("[role='tab']")[2] as HTMLElement;
    Object.defineProperty(last, "offsetLeft", { value: 500 });
    Object.defineProperty(last, "offsetWidth", { value: 100 });
    // Hidden, the strip has no width; once shown, it scrolls to the tab.
    Object.defineProperty(list, "clientWidth", { value: 300 });
    act(() => laidOut[laidOut.length - 1]?.());
    expect(list.scrollLeft).toBe(300);
    vi.unstubAllGlobals();
  });
});

describe("Pill tabs and the focus", () => {
  const tabsOf = (container: HTMLElement) =>
    Array.from(container.querySelectorAll<HTMLElement>("[role='tab']"));

  it("moves the focus to the selected tab when it was on the one before", () => {
    const view = (active: string) =>
      withProvider(<ShPillTabs active={active} onChange={noop} tabs={THREE} />);
    const { container, rerender } = render(view("a"));
    tabsOf(container)[0].focus();
    rerender(view("b"));
    expect(document.activeElement).toBe(tabsOf(container)[1]);
  });

  it("leaves the focus in the page's content, and takes it back when the content took it away", () => {
    const view = (active: string, extra: boolean) =>
      withProvider(
        <ShPageShell
          title="Stats"
          tabs={<ShPillTabs active={active} onChange={noop} tabs={THREE} />}
        >
          <button type="button">kept</button>
          {extra ? <button type="button">gone</button> : null}
        </ShPageShell>,
      );
    const { container, rerender } = render(view("a", true));
    const [kept, gone] = Array.from(
      container.querySelectorAll<HTMLElement>(".sh-page__body button"),
    );
    kept.focus();
    rerender(view("b", true));
    expect(document.activeElement).toBe(kept);
    gone.focus();
    rerender(view("c", false));
    expect(document.activeElement).toBe(tabsOf(container)[2]);
  });
});

describe("Page shell", () => {
  it("puts a navigation column at the page's start, the rest beside it", () => {
    const { container } = render(
      withProvider(
        <ShPageShell
          title="Settings"
          nav={<ShNavList ariaLabel="Settings" items={[{ id: "a", label: "A" }]} onSelect={noop} />}
        >
          body
        </ShPageShell>,
      ),
    );
    const page = container.querySelector(".sh-page") as HTMLElement;
    expect(page.getAttribute("data-sh-nav")).toBe("true");
    expect(Array.from(page.children, (c) => c.className)).toEqual([
      "sh-page__nav",
      "sh-page__main",
    ]);
    expect(page.querySelector(".sh-page__nav .sh-nav-list")).not.toBeNull();
    const main = page.querySelector(".sh-page__main") as HTMLElement;
    expect(Array.from(main.children, (c) => c.className)).toEqual([
      "sh-page__header",
      "sh-page__body",
    ]);
    const flat = render(withProvider(<ShPageShell title="Plain">body</ShPageShell>)).container;
    expect(flat.querySelector(".sh-page__main, .sh-page__nav")).toBeNull();
    expect(flat.querySelector(".sh-page")?.hasAttribute("data-sh-nav")).toBe(false);
  });

  it("lays the header out as a row, so left and right move between its buttons", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(
        <ShPageShell
          title="Settings"
          onBack={noop}
          backLabel="Back"
          headerExtra={<span>Level</span>}
          actions={[
            { id: "about", icon: null, label: "About", onActivate: noop },
            { id: "help", icon: null, label: "Help", onActivate: noop },
          ]}
          tabs={<span>tabs</span>}
        >
          body
        </ShPageShell>,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const header = container.querySelector(".sh-page__header") as HTMLElement;
    expect(header.getAttribute("data-layout")).toBe("row");
    expect(calls.find((c) => c.className === "sh-page__header")?.onActivate).toBeUndefined();
    expect(
      Array.from(header.children, (c) => c.getAttribute("class")?.replace("sh-focusable ", "")),
    ).toEqual(["sh-circle-btn", "sh-page__title", "sh-page__extra", "sh-btn-group"]);
    const buttons = header.querySelectorAll("[aria-label]");
    expect(Array.from(buttons, (b) => b.getAttribute("aria-label"))).toEqual([
      "Back",
      "About",
      "Help",
    ]);
    expect(header.nextElementSibling?.className).toBe("sh-page__tabs");

    const fallback = render(withProvider(<ShPageShell title="Plain">body</ShPageShell>)).container;
    const plain = fallback.querySelector(".sh-page__header") as HTMLElement;
    expect(plain.getAttribute("role")).toBe("group");
    expect(plain.hasAttribute("tabindex")).toBe(false);
  });

  it("scrolls the header's controls clear of the client's header when they take the focus", () => {
    expect(readCss("base.css")).toMatch(
      /\.sh-page__header :where\(\*\) \{ scroll-margin-block-start: calc\(var\(--sh-bar-top\) \+ 8px\); \}/,
    );
  });

  it("paints the client's page gradient", () => {
    expect(readCss("base.css")).toMatch(
      /background-image: var\(--sh-look-page-gradient, var\(--sh-page-gradient\)\);/,
    );
  });
});

describe("Tiles", () => {
  it("draws a tile in the row form of the client's card selector", () => {
    const { container } = render(
      withProvider(
        <ShTile
          title="Deck intro"
          description="The startup movie"
          art="url(x.png)"
          layout="row"
          selected
        />,
      ),
    );
    const tile = container.querySelector(".sh-tile") as HTMLElement;
    expect(tile.getAttribute("data-sh-layout")).toBe("row");
    expect(tile.querySelector(".sh-tile__art")).not.toBeNull();
    expect(tile.querySelector(".sh-tile__check")?.getAttribute("aria-hidden")).toBe("true");
    expect(readCss("tokens.css")).toMatch(/--sh-thumb-w: 100px;[\s\S]*--sh-thumb-w: 76px;/);
  });

  it("splits a grid into groups under headers with a line, all one focus group", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(
        <ShTileGrid
          label="Library"
          groups={[
            { id: "a", title: "A", children: <ShTile title="Ashfall" onActivate={noop} /> },
            { id: "b", title: "B", children: <ShTile title="Brickwork" onActivate={noop} /> },
          ]}
        />,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const grid = container.querySelector(".sh-tile-grid") as HTMLElement;
    const parts = Array.from(grid.children, (c) =>
      c.classList.contains("sh-tile-grid__header") ? `# ${c.textContent}` : c.textContent,
    );
    expect(parts).toEqual(["# A", "Ashfall", "# B", "Brickwork"]);
    expect(grid.querySelectorAll(".sh-tile-grid__header .sh-hairline")).toHaveLength(2);
    const group = calls.find((c) => String(c.className).includes("sh-tile-grid"));
    expect(group?.["flow-children"]).toBeUndefined();
    expect(readCss("base.css")).toMatch(
      /\.sh-tile-grid__header \{\s*grid-column: 1 \/ -1; position: sticky; top: 0;/,
    );
  });

  it("draws a group tile with its name, count and up to four previews", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShGroupTile
            name="Favorites"
            count="12 games"
            color="#7a3b2f"
            previews={["a.png", "b.png", "c.png", "d.png", "e.png"]}
            onActivate={onActivate}
          />
          <ShGroupTile name="Empty" />
        </>,
      ),
    );
    const [full, empty] = Array.from(container.querySelectorAll<HTMLElement>(".sh-group-tile"));
    expect(full.tagName).toBe("BUTTON");
    expect(full.style.getPropertyValue("--sh-group-color")).toBe("#7a3b2f");
    expect(full.querySelector(".sh-group-tile__name")?.textContent).toBe("Favorites");
    expect(full.querySelector(".sh-group-tile__count")?.textContent).toBe("12 games");
    expect(full.querySelectorAll(".sh-group-tile__preview img")).toHaveLength(4);
    expect(full.querySelector(".sh-group-tile__preview")?.getAttribute("aria-hidden")).toBe("true");
    click(full);
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(empty.style.getPropertyValue("--sh-group-color")).toBe("");
    expect(empty.querySelector(".sh-group-tile__preview, .sh-group-tile__count")).toBeNull();
    expect(readCss("tokens.css")).toMatch(/--sh-group-tile-bg: #313d53;/);
  });
});

describe("Shelves", () => {
  it("is one horizontal group of the caller's items, with a mask at its end", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const listeners = recordListeners();
    const { container } = render(
      withProvider(
        <ShShelf label="Recent games">
          <ShArtBox title="One" onActivate={noop} />
          <ShArtBox title="Two" onActivate={noop} />
        </ShShelf>,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const shelf = calls.find((c) => String(c.className).includes("sh-shelf"));
    expect(shelf?.["flow-children"]).toBe("row");
    expect(shelf?.["aria-label"]).toBe("Recent games");
    expect(container.querySelectorAll(".sh-shelf__items > .sh-art-box")).toHaveLength(2);
    expect(container.querySelector(".sh-shelf__backdrop")).toBeNull();
    expect(listeners.added).toEqual([]);
    listeners.restore();
    expect(readCss("base.css")).toMatch(
      /\.sh-shelf__items \{[^}]*mask-image: linear-gradient\(to right, #000 calc\(100% - 48px\), transparent\);/,
    );
  });

  it("reports the item that takes focus and draws the caller's art behind", () => {
    const focused: number[] = [];
    const { container } = render(
      withProvider(
        <ShShelf
          label="Recent"
          backdrop="url(two.png)"
          onItemFocus={(index) => focused.push(index)}
        >
          <ShArtBox title="One" onActivate={noop} />
          <ShArtBox title="Two" onActivate={noop} />
        </ShShelf>,
      ),
    );
    const arts = container.querySelectorAll<HTMLElement>(".sh-shelf__items > .sh-art-box");
    act(() => arts[1].focus());
    act(() => arts[0].focus());
    expect(focused).toEqual([1, 0]);
    const backdrop = container.querySelector(".sh-shelf__backdrop") as HTMLElement;
    expect(backdrop.style.getPropertyValue("--sh-art")).toBe("url(two.png)");
    expect(backdrop.getAttribute("aria-hidden")).toBe("true");
  });
});
