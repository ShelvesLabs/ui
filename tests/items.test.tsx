import { describe, expect, it, vi } from "vitest";
import * as library from "../src";
import * as entry from "../src/items";
import { ShDateMark, ShFeedItem, ShPrice, ShProgressRow, ShStatusBar } from "../src/items";
import { click, createMockFocusable, render, withProvider } from "./helpers";

describe("Items", () => {
  it("offers its pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual([
      "ShDateMark",
      "ShFeedItem",
      "ShPrice",
      "ShProgressRow",
      "ShStatusBar",
    ]);
    for (const name of Object.keys(entry)) expect(name in library, name).toBe(false);
  });

  it("draws a status bar's main button, its facts as no stops, and its actions", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(
        <ShStatusBar
          main={<button type="button">Play</button>}
          facts={[
            { id: "last", label: "Last played", value: "Today" },
            { id: "time", label: "Play time", value: "12 h" },
          ]}
          actions={[{ id: "more", icon: "…", label: "More", onActivate: () => undefined }]}
        />,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    expect([...container.querySelectorAll("dt")].map((d) => d.textContent)).toEqual([
      "Last played",
      "Play time",
    ]);
    expect(container.querySelector("dd")?.textContent).toBe("Today");
    expect(calls.some((c) => String(c.className).includes("sh-status-bar__fact"))).toBe(false);
    expect(container.querySelector("[aria-label='More']")).not.toBeNull();
  });

  it("draws a progress row in progress, done and locked, one stop with its actions", () => {
    const onActivate = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(
        <>
          <ShProgressRow
            title="Collector"
            value={12}
            max={30}
            valueText="12 of 30"
            meta="Rare"
            onActivate={onActivate}
            okLabel="Details"
          />
          <ShProgressRow title="First steps" done doneText="Unlocked 3 May" />
          <ShProgressRow title="Secret" art={<span>art</span>} locked value={0} />
        </>,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const rows = container.querySelectorAll(".sh-progress-row");
    const bar = rows[0]?.querySelector("[role='progressbar']");
    expect(bar?.getAttribute("aria-label")).toBe("Collector");
    expect(bar?.getAttribute("aria-valuetext")).toBe("12 of 30");
    expect(rows[0]?.querySelector(".sh-progress-row__meta")?.textContent).toBe("Rare");
    expect(rows[1]?.querySelector("[role='progressbar']")).toBeNull();
    expect(rows[1]?.textContent).toContain("Unlocked 3 May");
    expect(rows[2]?.getAttribute("data-sh-locked")).toBe("true");
    expect(calls.filter((c) => String(c.className).includes("sh-progress-row"))).toHaveLength(3);
    click(rows[0] ?? null);
    expect(onActivate).toHaveBeenCalledOnce();
  });

  it("draws a feed item with its headline, time, body and media", () => {
    const { container } = render(
      withProvider(
        <ShFeedItem
          avatar={<span>A</span>}
          headline="Ana finished Tidewater"
          time="2 h ago"
          body="Her first run"
          media={<span className="m">art</span>}
        />,
      ),
    );
    expect(container.querySelector(".sh-feed-item__time")?.textContent).toBe("2 h ago");
    expect(container.querySelector(".sh-feed-item__media .m")).not.toBeNull();
  });

  it("names a struck price as the original and draws a discount block", () => {
    const { container } = render(
      withProvider(
        <>
          <ShPrice final="$12" original="$20" discount="-40%" originalLabel="Original price" />
          <ShPrice final="Free" />
        </>,
      ),
    );
    const [deal, plain] = container.querySelectorAll(".sh-price");
    expect(deal?.querySelector("s")?.textContent).toBe("Original price $20");
    expect(deal?.querySelector(".sh-price__discount")?.textContent).toBe("-40%");
    expect(plain?.querySelector("s")).toBeNull();
  });

  it("names a date mark by the full date, with a month and day or a live text", () => {
    const { container } = render(
      withProvider(
        <>
          <ShDateMark label="12 December" month="Dec" day="12" />
          <ShDateMark label="Live now" live="Live" />
        </>,
      ),
    );
    const [date, live] = container.querySelectorAll(".sh-date-mark");
    expect(date?.getAttribute("aria-label")).toBe("12 December");
    expect(date?.textContent).toBe("Dec12");
    expect(live?.getAttribute("data-sh-live")).toBe("true");
  });
});
