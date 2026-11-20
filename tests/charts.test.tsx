import { describe, expect, it } from "vitest";
import * as charts from "../src/charts";
import { ShBarList, ShColumnChart, ShMeter, ShMetric } from "../src/charts";
import * as library from "../src";
import { createMockFocusable, readCss, recordListeners, render, withProvider } from "./helpers";

const DAYS = [
  { id: "mon", label: "Mon", value: 30, valueText: "30 min" },
  { id: "tue", label: "Tue", value: 120, valueText: "2 h" },
  { id: "wed", label: "Wed", value: 0, valueText: "None" },
];

describe("Charts", () => {
  it("offers the four pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(charts).sort()).toEqual([
      "ShBarList",
      "ShColumnChart",
      "ShMeter",
      "ShMetric",
    ]);
    for (const name of Object.keys(charts)) expect(name in library, name).toBe(false);
  });

  it("draws a metric as a focus stop without an action", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(<ShMetric label="This week" value="12 h" detail="2 h more than last week" />, {
        focus: { FocusTarget: MockFocusable },
      }),
    );
    expect(container.querySelector(".sh-metric__label")?.textContent).toBe("This week");
    expect(container.querySelector(".sh-metric__value")?.textContent).toBe("12 h");
    expect(container.querySelector(".sh-metric__detail")?.textContent).toBe(
      "2 h more than last week",
    );
    const stop = calls.find((c) => c.className === "sh-metric");
    expect(stop?.onActivate).toBeTypeOf("function");
  });

  it("draws a column per value, each a stop naming its label and value", () => {
    const { container } = render(
      withProvider(<ShColumnChart label="Time played" columns={DAYS} />),
    );
    const chart = container.querySelector(".sh-column-chart") as HTMLElement;
    expect(chart.getAttribute("role")).toBe("list");
    expect(chart.getAttribute("aria-label")).toBe("Time played");
    const columns = Array.from(chart.querySelectorAll<HTMLElement>(".sh-column-chart__column"));
    expect(columns.map((c) => c.getAttribute("role"))).toEqual([
      "listitem",
      "listitem",
      "listitem",
    ]);
    expect(columns.map((c) => c.tabIndex)).toEqual([0, 0, 0]);
    expect(columns.map((c) => c.textContent)).toEqual(["30 minMon", "2 hTue", "NoneWed"]);
    const heights = columns.map((c) =>
      (c.querySelector(".sh-column-chart__bar") as HTMLElement).style.getPropertyValue(
        "--sh-share",
      ),
    );
    expect(heights).toEqual(["25%", "100%", "0%"]);
    const capped = render(
      withProvider(<ShColumnChart label="T" columns={DAYS} max={240} />),
    ).container;
    expect(
      capped
        .querySelectorAll<HTMLElement>(".sh-column-chart__bar")[1]
        .style.getPropertyValue("--sh-share"),
    ).toBe("50%");
  });

  it("draws a bar per line with its label, meta and value, each line a stop", () => {
    const { container } = render(
      withProvider(
        <ShBarList
          label="By game"
          items={[
            { id: "a", label: "Tidewater", meta: "Puzzle", value: 3, valueText: "3 h" },
            { id: "b", label: "Ember Hollow", value: 1, valueText: "1 h" },
          ]}
        />,
      ),
    );
    const lines = Array.from(container.querySelectorAll<HTMLElement>(".sh-bar-list__item"));
    expect(lines.map((l) => l.tabIndex)).toEqual([0, 0]);
    expect(lines[0].querySelector(".sh-bar-list__meta")?.textContent).toBe("Puzzle");
    expect(lines[1].querySelector(".sh-bar-list__meta")).toBeNull();
    expect(lines.map((l) => l.querySelector(".sh-bar-list__value")?.textContent)).toEqual([
      "3 h",
      "1 h",
    ]);
    const shares = lines.map((l) =>
      (l.querySelector(".sh-bar-list__bar") as HTMLElement).style.getPropertyValue("--sh-share"),
    );
    expect(shares[0]).toBe("100%");
    expect(Number.parseFloat(shares[1])).toBeCloseTo(100 / 3);
  });

  it("splits a meter by share and tone, its legend naming every segment", () => {
    const { container } = render(
      withProvider(
        <ShMeter
          label="Storage"
          total={100}
          segments={[
            { id: "games", label: "Games", value: 60, valueText: "60 GB", tone: "accent" },
            { id: "other", label: "Other", value: 15, valueText: "15 GB" },
          ]}
        />,
      ),
    );
    const meter = container.querySelector(".sh-meter") as HTMLElement;
    expect(meter.getAttribute("aria-label")).toBe("Storage");
    const parts = Array.from(meter.querySelectorAll<HTMLElement>(".sh-meter__part"));
    expect(
      parts.map((p) => [p.getAttribute("data-sh-tone"), p.style.getPropertyValue("--sh-share")]),
    ).toEqual([
      ["accent", "60%"],
      ["neutral", "15%"],
    ]);
    expect(meter.querySelector(".sh-meter__bar")?.getAttribute("aria-hidden")).toBe("true");
    const legend = Array.from(meter.querySelectorAll(".sh-meter__item"));
    expect(legend.map((i) => i.textContent)).toEqual(["Games60 GB", "Other15 GB"]);
    expect(
      legend.map((i) => i.querySelector(".sh-meter__dot")?.getAttribute("data-sh-tone")),
    ).toEqual(["accent", "neutral"]);
  });

  it("schedules nothing and listens on no document or window", () => {
    const listeners = recordListeners();
    const { unmount } = render(
      withProvider(
        <>
          <ShMetric label="A" value="1" />
          <ShColumnChart label="B" columns={DAYS} />
          <ShBarList label="C" items={DAYS} />
          <ShMeter label="D" segments={DAYS} />
        </>,
      ),
    );
    unmount();
    expect(listeners.added).toEqual([]);
    listeners.restore();
  });

  it("sizes the charts from the density tokens", () => {
    const tokens = readCss("tokens.css");
    expect(tokens).toMatch(/--sh-chart-h: 160px;[\s\S]*--sh-chart-h: 120px;/);
    expect(tokens).toMatch(/--sh-meter-h: 8px;[\s\S]*--sh-meter-h: 6px;/);
    const base = readCss("base.css");
    expect(base).toMatch(/\.sh-bar-list__track \{[^}]*height: var\(--sh-slider-track\);/);
    expect(base).toMatch(
      /\.sh-meter__bar \{[^}]*height: var\(--sh-meter-h\);[^}]*border-radius: var\(--sh-radius-pill\);/,
    );
  });
});
