import { describe, expect, it, vi } from "vitest";
import * as charts from "../src/charts";
import {
  ShBarList,
  ShColumnChart,
  ShLevelIndicator,
  ShLevelMeter,
  ShMeter,
  ShMetric,
  ShTrendChart,
} from "../src/charts";
import * as library from "../src";
import {
  click,
  createMockFocusable,
  key,
  readCss,
  recordListeners,
  render,
  withProvider,
} from "./helpers";
import type { Recorded } from "./helpers";

const DAYS = [
  { id: "mon", label: "Mon", value: 30, valueText: "30 min" },
  { id: "tue", label: "Tue", value: 120, valueText: "2 h" },
  { id: "wed", label: "Wed", value: 0, valueText: "None" },
];

describe("Charts", () => {
  it("offers its pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(charts).sort()).toEqual([
      "ShBarList",
      "ShColumnChart",
      "ShLevelIndicator",
      "ShLevelMeter",
      "ShMeter",
      "ShMetric",
      "ShTrendChart",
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

  it("opens a column by its id, and shows no A on one that only shows", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onActivate = vi.fn();
    const ui = { focus: { FocusTarget: MockFocusable } };
    const { container } = render(
      withProvider(
        <ShColumnChart label="Play time" columns={DAYS} onActivate={onActivate} okLabel="Open" />,
        ui,
      ),
    );
    expect(container.querySelector(".sh-column-chart")?.getAttribute("role")).toBe("group");
    const columns = Array.from(container.querySelectorAll(".sh-column-chart__column"));
    expect(columns.map((c) => c.getAttribute("role"))).toEqual(["button", "button", "button"]);
    click(columns[1]);
    expect(onActivate).toHaveBeenCalledExactlyOnceWith("tue");
    expect(calls.some((c) => c.onOKActionDescription === "Open")).toBe(true);
    expect(columns[1].getAttribute("aria-label")).toBe("Tue: 2 h");
    const plain = render(
      withProvider(<ShColumnChart label="Play time" columns={DAYS} />),
    ).container;
    expect(plain.querySelector(".sh-column-chart")?.getAttribute("role")).toBe("list");
    expect(plain.querySelector(".sh-focusable, .sh-column-chart__column[aria-label]")).toBeNull();
  });

  it("names a point by its own name where it has one", () => {
    const points = [{ ...DAYS[0], label: "", name: "December 1" }, DAYS[1]];
    const { container } = render(withProvider(<ShTrendChart label="x" points={points} />));
    const names = Array.from(container.querySelectorAll("[role='listitem']"), (p) =>
      p.getAttribute("aria-label"),
    );
    expect(names).toEqual(["December 1: 30 min", "Tue: 2 h"]);
  });

  it("names a column by its own name where its label is empty", () => {
    const columns = [{ ...DAYS[1], label: "", name: "December 2" }];
    const { container } = render(
      withProvider(<ShColumnChart label="x" columns={columns} onActivate={() => {}} />),
    );
    expect(container.querySelector("[role='button']")?.getAttribute("aria-label")).toBe(
      "December 2: 2 h",
    );
  });

  it("tells each column where it sits, for a value wider than its column", () => {
    const at = (columns: typeof DAYS) =>
      Array.from(
        render(
          withProvider(<ShColumnChart label="x" columns={columns} />),
        ).container.querySelectorAll<HTMLElement>(".sh-column-chart__column"),
        (c) => c.style.getPropertyValue("--sh-at"),
      );
    expect(at(DAYS)).toEqual(["0", "0.5", "1"]);
    expect(at(DAYS.slice(0, 1))).toEqual(["0.5"]);
    const points = render(withProvider(<ShTrendChart label="x" points={DAYS} />)).container;
    expect(
      Array.from(points.querySelectorAll<HTMLElement>(".sh-column-chart__column"), (c) =>
        c.style.getPropertyValue("--sh-at"),
      ),
    ).toEqual(["0", "0.5", "1"]);
  });

  it("names the trend line in the legend only while there is one", () => {
    const labels = (trend?: number) =>
      Array.from(
        render(
          withProvider(
            <ShColumnChart
              label="x"
              columns={DAYS.map((d) => ({ ...d, trend }))}
              trendLabel="Last week"
              legend={[{ tone: "accent", label: "This week" }]}
            />,
          ),
        ).container.querySelectorAll(".sh-meter__label"),
        (l) => l.textContent,
      );
    expect(labels(40)).toEqual(["This week", "Last week"]);
    expect(labels()).toEqual(["This week"]);
    const alone = render(
      withProvider(
        <ShColumnChart
          label="x"
          columns={DAYS.map((d) => ({ ...d, trend: 1 }))}
          trendLabel="Before"
        />,
      ),
    ).container;
    expect(alone.querySelectorAll(".sh-chart .sh-chart__line-mark")).toHaveLength(1);
  });

  it("opens a line and its menu, and leaves text lines alone", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const open = vi.fn();
    const more = vi.fn();
    const items = [{ ...DAYS[0], onActivate: open, onOptions: more }, DAYS[1]];
    const list = (lines?: "text") => (
      <ShBarList label="x" items={items} lines={lines} okLabel="Open" optionsLabel="Options" />
    );
    const { container } = render(withProvider(list(), { focus: { FocusTarget: MockFocusable } }));
    const lines = Array.from(container.querySelectorAll<HTMLElement>(".sh-bar-list__item"));
    expect(lines.map((l) => l.getAttribute("role"))).toEqual(["button", "group"]);
    expect(container.querySelector(".sh-bar-list")?.getAttribute("role")).toBe("group");
    click(lines[0]);
    expect(open).toHaveBeenCalledOnce();
    const stops = calls.filter((c) => String(c.className).includes("sh-bar-list__item"));
    (stops[0].onOptionsButton as () => void)();
    expect(more).toHaveBeenCalledOnce();
    expect(stops.map((s) => s.onOptionsActionDescription)).toEqual(["Options", undefined]);
    expect(stops.map((s) => s.onOKActionDescription)).toEqual(["Open", undefined]);

    const text = render(withProvider(list("text"))).container;
    expect(text.querySelector(".sh-bar-list")?.getAttribute("role")).toBe("list");
    expect(text.querySelector("[tabindex], [role='button']")).toBeNull();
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
            { id: "b", label: "Ember Hollow", value: 1, valueText: "1 h", tone: "warning" },
          ]}
        />,
      ),
    );
    const lines = Array.from(container.querySelectorAll<HTMLElement>(".sh-bar-list__item"));
    const tones = lines.map((l) =>
      l.querySelector(".sh-bar-list__bar")?.getAttribute("data-sh-tone"),
    );
    expect(tones).toEqual([null, "warning"]);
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

  it("draws text lines with their places and art, the list no stop without an action", () => {
    const { container } = render(
      withProvider(
        <ShBarList
          label="Most launched"
          lines="text"
          ranked
          items={[
            { id: "a", label: "Tidewater", value: 12, valueText: "12", art: <i className="art" /> },
            { id: "b", label: "Ember Hollow", value: 6, valueText: "6" },
          ]}
        />,
      ),
    );
    const list = container.querySelector(".sh-bar-list") as HTMLElement;
    expect(list.getAttribute("role")).toBe("list");
    expect(container.querySelector("[tabindex]")).toBeNull();
    const lines = Array.from(list.querySelectorAll<HTMLElement>(".sh-bar-list__item"));
    expect(lines.map((l) => l.getAttribute("role"))).toEqual(["listitem", "listitem"]);
    const places = lines.map((l) => l.querySelector(".sh-bar-list__place"));
    expect(places.map((p) => p?.textContent)).toEqual(["1", "2"]);
    expect(places.every((p) => p?.getAttribute("aria-hidden") === "true")).toBe(true);
    expect(lines[0].querySelector(".sh-bar-list__lead .art")).not.toBeNull();
    expect(lines.map((l) => l.dataset.shLead)).toEqual(["true", "true"]);
    expect(lines[1].querySelector(".sh-bar-list__value")?.textContent).toBe("6");
  });

  it("makes a list of text lines one stop when it has an action", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <ShBarList label="Most launched" lines="text" items={DAYS} onActivate={onActivate} />,
      ),
    );
    const list = container.querySelector(".sh-bar-list") as HTMLElement;
    expect(list.tabIndex).toBe(0);
    expect(list.getAttribute("role")).toBe("list");
    expect(container.querySelectorAll("[tabindex]")).toHaveLength(1);
    expect(list.querySelector(".sh-bar-list__lead")).toBeNull();
    click(list.querySelector(".sh-bar-list__label"));
    key(list, "Enter");
    expect(onActivate).toHaveBeenCalledTimes(2);
  });

  it("gives the host one target for text lines, acting only with an action", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const ui = { focus: { FocusTarget: MockFocusable } };
    const named = (name: string) => calls.filter((c) => String(c.className).includes(name));
    render(withProvider(<ShBarList label="A" lines="text" items={DAYS} />, ui));
    expect(named("sh-bar-list__item")).toHaveLength(0);
    const [still] = named("sh-bar-list") as Recorded[];
    expect(still.onActivate).toBeUndefined();
    expect(still["flow-children"]).toBeUndefined();
    calls.length = 0;
    const onActivate = vi.fn();
    render(
      withProvider(
        <ShBarList label="B" lines="text" items={DAYS} onActivate={onActivate} okLabel="All" />,
        ui,
      ),
    );
    const [acting] = named("sh-bar-list") as Recorded[];
    expect(acting.onOKActionDescription).toBe("All");
    (acting.onActivate as () => void)();
    expect(onActivate).toHaveBeenCalledTimes(1);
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
    expect(base).toMatch(/\.sh-bar-list__lead \{ grid-row: 1 \/ span 2;/);
    expect(base).toMatch(
      /\.sh-meter__bar \{[^}]*height: var\(--sh-meter-h\);[^}]*border-radius: var\(--sh-radius-pill\);/,
    );
  });

  it("marks a metric's change by direction and tone, the direction written", () => {
    const { container } = render(
      withProvider(
        <>
          <ShMetric
            label="Played"
            value="12 h"
            change={{ direction: "up", text: "+2 h", good: true, directionText: "Up" }}
          />
          <ShMetric
            label="Crashes"
            value="3"
            change={{ direction: "up", text: "+1", good: false, directionText: "Up" }}
          />
          <ShMetric
            label="Games"
            value="40"
            change={{ direction: "flat", text: "same", directionText: "No change" }}
          />
        </>,
      ),
    );
    const changes = container.querySelectorAll(".sh-metric__change");
    expect([...changes].map((c) => c.getAttribute("data-sh-tone"))).toEqual(["ok", "danger", null]);
    expect(changes[0]?.textContent).toBe("▲Up+2 h");
    expect(changes[2]?.querySelector(".sh-sr-only")?.textContent).toBe("No change");
  });

  it("stacks a column's parts at their shares and names their tones in a legend", () => {
    const { container } = render(
      withProvider(
        <ShColumnChart
          label="Play time by day"
          legend={[
            { tone: "accent", label: "Games" },
            { tone: "ok", label: "Apps" },
          ]}
          columns={[
            {
              id: "mon",
              label: "Mon",
              value: 100,
              valueText: "100 min",
              parts: [
                { tone: "accent", value: 75 },
                { tone: "ok", value: 25 },
              ],
            },
            { id: "tue", label: "Tue", value: 50, valueText: "50 min", trend: 40 },
          ]}
        />,
      ),
    );
    const parts = container.querySelectorAll(".sh-column-chart__part");
    expect([...parts].map((p) => (p as HTMLElement).style.getPropertyValue("--sh-share"))).toEqual([
      "75%",
      "25%",
    ]);
    expect(container.querySelectorAll(".sh-meter__item")).toHaveLength(2);
    expect(container.querySelector(".sh-chart-line")).toBeNull();
  });

  it("draws a trend over the columns when each has a point, and a trend chart with an area", () => {
    const { container } = render(
      withProvider(
        <>
          <ShColumnChart
            label="Sessions"
            columns={DAYS.map((d, at) => ({ ...d, trend: 60 * (at + 1) }))}
          />
          <ShTrendChart label="Frame time" points={DAYS} area />
        </>,
      ),
    );
    const lines = container.querySelectorAll(".sh-chart-line polyline");
    expect(lines).toHaveLength(2);
    expect(lines[0]?.getAttribute("points")?.split(" ")).toHaveLength(3);
    expect(container.querySelector(".sh-chart-line__area")).not.toBeNull();
    const points = container.querySelectorAll(".sh-trend-chart [role='listitem']");
    expect(points[1]?.getAttribute("aria-label")).toBe("Tue: 2 h");
  });

  it("heads a meter with its title and total, and leaves the legend out when asked", () => {
    const { container } = render(
      withProvider(
        <ShMeter
          label="Storage"
          title="Internal storage"
          totalText="12 GB of 64 GB"
          legend={false}
          segments={[{ id: "used", label: "Used", value: 12, valueText: "12 GB", tone: "accent" }]}
          total={64}
        />,
      ),
    );
    expect(container.querySelector(".sh-bar-list__head")?.textContent).toBe(
      "Internal storage12 GB of 64 GB",
    );
    expect(container.querySelector(".sh-meter__legend")).toBeNull();
  });

  it("draws a level as a battery in the warning tone when low, with a bolt while charging", () => {
    const { container } = render(
      withProvider(
        <>
          <ShLevelIndicator level={0.8} label="Battery" text="80%" />
          <ShLevelIndicator level={0.15} label="Controller" charging />
        </>,
      ),
    );
    const [full, low] = container.querySelectorAll(".sh-level__body");
    expect(full?.getAttribute("aria-label")).toBe("Battery: 80%");
    expect(full?.getAttribute("data-sh-tone")).toBe("ok");
    expect(low?.getAttribute("data-sh-tone")).toBe("warning");
    expect(low?.querySelector(".sh-level__bolt")).not.toBeNull();
    expect(container.querySelector(".sh-level__text")?.textContent).toBe("80%");
  });

  it("lights a level meter up to the level, the top fifth in the warning tone", () => {
    const { container, rerender } = render(
      withProvider(<ShLevelMeter level={0.5} label="Microphone" />),
    );
    const meter = container.querySelector("[role='meter']");
    expect(meter?.getAttribute("aria-valuenow")).toBe("50");
    const lit = () =>
      [...container.querySelectorAll(".sh-level-meter__part")].map((p) =>
        p.getAttribute("data-sh-lit"),
      );
    expect(lit().filter(Boolean)).toHaveLength(5);
    rerender(withProvider(<ShLevelMeter level={1} label="Microphone" />));
    expect(lit().slice(8)).toEqual(["warning", "warning"]);
  });
});
