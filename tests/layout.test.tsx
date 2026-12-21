import { describe, expect, it, vi } from "vitest";
import { ShBlock, ShBlockGrid, ShLetterRail, ShListWindow, ShScrollArea } from "../src";
import { click, createMockFocusable, readCss, render, withProvider } from "./helpers";

describe("Layout", () => {
  it("caps a scroll area at its height, names it as a region and never makes it a stop", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(
        <ShScrollArea maxHeight={260} label="Developers">
          <p>a</p>
        </ShScrollArea>,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const area = container.querySelector(".sh-scroll-area") as HTMLElement;
    expect(area.style.maxHeight).toBe("260px");
    expect(area.getAttribute("role")).toBe("region");
    expect(area.getAttribute("aria-label")).toBe("Developers");
    expect(calls).toHaveLength(0);
    expect(readCss("base.css")).toMatch(/\.sh-scroll-area \{ overflow-y: auto;/);
  });

  it("makes a stop of each letter with items, jumps by it and marks the current one", () => {
    const onJump = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(
        <ShLetterRail
          letters={["A", "B", "C"]}
          available={["A", "C"]}
          current="C"
          onJump={onJump}
          label="Jump to letter"
        />,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    expect(
      calls.filter((c) => String(c.className).includes("sh-letter-rail__letter")),
    ).toHaveLength(2);
    const letters = container.querySelectorAll(".sh-letter-rail__letter");
    expect(letters[1]?.getAttribute("data-sh-empty")).toBe("true");
    expect(letters[1]?.getAttribute("aria-hidden")).toBe("true");
    expect(letters[2]?.getAttribute("aria-current")).toBe("true");
    click(letters[2] ?? null);
    expect(onJump).toHaveBeenCalledWith("C");
  });

  it("lays blocks by their span, all whole under 960 px", () => {
    const { container } = render(
      withProvider(
        <ShBlockGrid>
          <ShBlock span="third">a</ShBlock>
          <ShBlock span="half">b</ShBlock>
          <ShBlock>c</ShBlock>
        </ShBlockGrid>,
      ),
    );
    const spans = [...container.querySelectorAll(".sh-block")].map((b) =>
      b.getAttribute("data-sh-span"),
    );
    expect(spans).toEqual(["third", "half", "whole"]);
    const base = readCss("base.css");
    expect(base).toMatch(/\.sh-block \{ grid-column: span 6;/);
    expect(base).toMatch(
      /@container sh-page \(min-width: 960px\) \{[^@]*\.sh-block\[data-sh-span="third"\] \{ grid-column: span 2; \}/,
    );
  });

  it("moves the focus between blocks as they sit, through the client's grid flow", () => {
    const { MockFocusable, calls } = createMockFocusable();
    render(
      withProvider(
        <ShBlockGrid>
          <ShBlock span="half">a</ShBlock>
          <ShBlock span="half">b</ShBlock>
        </ShBlockGrid>,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const grid = calls.find((c) => String(c.className).includes("sh-block-grid"));
    expect(grid?.["flow-children"]).toBe("grid");
    const blocks = calls.filter((c) => String(c.className).split(" ").includes("sh-block"));
    expect(blocks.map((c) => [c["flow-children"], c["data-sh-span"]])).toEqual([
      ["column", "half"],
      ["column", "half"],
    ]);
  });

  it("draws a long list a window at a time until every item is drawn", () => {
    const items = Array.from({ length: 5 }, (_, at) => `item ${at}`);
    const { container } = render(
      withProvider(
        <ShListWindow
          items={items}
          size={2}
          moreLabel="Show 2 more"
          render={(item) => <p key={item}>{item}</p>}
        />,
      ),
    );
    expect(container.querySelectorAll("p")).toHaveLength(2);
    click(container.querySelector(".sh-btn"));
    click(container.querySelector(".sh-btn"));
    expect(container.querySelectorAll("p")).toHaveLength(5);
    expect(container.querySelector(".sh-btn")).toBeNull();
  });
});

describe("ShScrollArea following the focus", () => {
  // Boxes laid out as on a screen: the area 100 px tall from y 0, each row 40 px tall.
  function laidOut(container: HTMLElement) {
    const area = container.querySelector(".sh-scroll-area") as HTMLElement;
    const rows = Array.from(area.querySelectorAll("button"));
    const box = (top: number, height: number) =>
      ({ top, bottom: top + height, left: 0, right: 100, width: 100, height }) as DOMRect;
    let scrolled = 0;
    Object.defineProperty(area, "scrollTop", {
      get: () => scrolled,
      set: (to: number) => {
        scrolled = Math.max(0, to);
      },
    });
    area.getBoundingClientRect = () => box(0, 100);
    rows.forEach((row, at) => {
      row.getBoundingClientRect = () => box(at * 40 - area.scrollTop, 40);
    });
    return { area, rows };
  }
  const list = (follow: boolean) => (
    <ShScrollArea maxHeight={100} followFocus={follow}>
      {["a", "b", "c", "d", "e"].map((id) => (
        <button key={id} type="button">
          {id}
        </button>
      ))}
    </ShScrollArea>
  );

  it("scrolls the area by the least that shows the focused element", () => {
    const { container } = render(withProvider(list(true)));
    const { area, rows } = laidOut(container);
    rows[1]?.focus();
    expect(area.scrollTop).toBe(0);
    rows[3]?.focus();
    expect(area.scrollTop).toBe(68);
    rows[0]?.focus();
    expect(area.scrollTop).toBe(0);
    rows[2]?.focus();
    expect(area.scrollTop).toBe(28);
  });

  it("leaves the area where it is without followFocus", () => {
    const { container } = render(withProvider(list(false)));
    const { area, rows } = laidOut(container);
    rows[4]?.focus();
    expect(area.scrollTop).toBe(0);
  });
});
