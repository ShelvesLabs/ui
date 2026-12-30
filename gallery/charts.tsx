import { ShLevelIndicator, ShLevelMeter, ShTrendChart } from "@shelveslabs/ui/charts";
import { ShBarList, ShColumnChart, ShMeter, ShMetric } from "@shelveslabs/ui/charts";
import type { ShChartValue } from "@shelveslabs/ui/charts";
import type { GalleryFamily } from "./types";

const week: ShChartValue[] = [
  { id: "mon", label: "Mon", value: 42, valueText: "42 min" },
  { id: "tue", label: "Tue", value: 95, valueText: "1 h 35 min" },
  { id: "wed", label: "Wed", value: 18, valueText: "18 min" },
  { id: "thu", label: "Thu", value: 130, valueText: "2 h 10 min" },
  { id: "fri", label: "Fri", value: 76, valueText: "1 h 16 min" },
  { id: "sat", label: "Sat", value: 210, valueText: "3 h 30 min" },
  { id: "sun", label: "Sun", value: 150, valueText: "2 h 30 min" },
];

const metrics = () => (
  <>
    <ShMetric label="Total play time" value="38 h" detail="Last 30 days" />
    <ShMetric label="Sessions" value="64" />
  </>
);

const bars = () => (
  <ShBarList
    label="Time per game"
    items={[
      { id: "a", label: "Starfall Voyage", value: 1320, valueText: "22 h", meta: "31 sessions" },
      { id: "b", label: "Mossy Depths", value: 780, valueText: "13 h", meta: "18 sessions" },
      { id: "c", label: "Paper Harbor", value: 240, valueText: "4 h", meta: "9 sessions" },
      { id: "d", label: "Tiny Orchard", value: 60, valueText: "1 h", meta: "2 sessions" },
    ]}
  />
);

const toned = () => (
  <ShBarList
    label="Frame time"
    items={[
      { id: "a", label: "Home", value: 9, valueText: "9 ms", tone: "ok" },
      { id: "b", label: "Library", value: 21, valueText: "21 ms", tone: "warning" },
      { id: "c", label: "Store", value: 41, valueText: "41 ms", tone: "danger" },
    ]}
  />
);

const meter = () => (
  <ShMeter
    label="Storage"
    segments={[
      { id: "games", label: "Games", value: 180, valueText: "180 GB", tone: "accent" },
      { id: "shots", label: "Screenshots", value: 22, valueText: "22 GB", tone: "info" },
      { id: "mods", label: "Plugins", value: 6, valueText: "6 GB", tone: "warning" },
      { id: "free", label: "Free", value: 52, valueText: "52 GB", tone: "neutral" },
    ]}
  />
);

const full = () => (
  <ShMeter
    label="Backup quota"
    segments={[
      { id: "used", label: "Used", value: 96, valueText: "96 %", tone: "danger" },
      { id: "free", label: "Free", value: 4, valueText: "4 %", tone: "neutral" },
    ]}
  />
);

const stacked = () => (
  <ShColumnChart
    label="Play time per day"
    legend={[
      { tone: "accent", label: "Games" },
      { tone: "info", label: "Apps" },
    ]}
    columns={week.map((d, at) => ({
      ...d,
      parts: [
        { tone: "accent", value: d.value * 0.7 },
        { tone: "info", value: d.value * 0.3 },
      ],
      trend: 60 + at * 20,
    }))}
  />
);

const noop = () => {};

// A month, whose columns are narrower than their values.
const month = () => (
  <ShColumnChart
    label="Play time per day"
    legend={[{ tone: "accent", label: "December" }]}
    trendLabel="November"
    okLabel="Open the day"
    onActivate={noop}
    columns={Array.from({ length: 31 }, (_, at) => {
      const day = week[at % 7];
      const label = at % 5 === 0 ? String(at + 1) : "";
      const name = `December ${at + 1}`;
      return { ...day, id: String(at + 1), label, name, trend: week[(at + 3) % 7].value };
    })}
  />
);

const opens = () => (
  <ShBarList
    label="Time per game"
    okLabel="Open"
    optionsLabel="Options"
    items={[
      { id: "a", label: "Starfall Voyage", value: 1320, valueText: "22 h", meta: "62 %" },
      { id: "b", label: "Mossy Depths", value: 780, valueText: "13 h", meta: "38 %" },
    ].map((item) => ({ ...item, onActivate: noop, onOptions: noop }))}
  />
);

const changes = () => (
  <>
    <ShMetric
      label="Play time"
      value="38 h"
      change={{ direction: "up", text: "+6 h on last month", good: true, directionText: "Up" }}
    />
    <ShMetric
      label="Crashes"
      value="3"
      change={{ direction: "up", text: "+2", good: false, directionText: "Up" }}
    />
  </>
);

export const charts: GalleryFamily = {
  id: "charts",
  title: "charts",
  summary:
    "Numbers drawn for the D-pad, from `@shelveslabs/ui/charts`. Each value is a focus stop, and no segment is told apart by color alone.",
  entries: [
    {
      name: "ShMetric",
      entry: "./charts",
      summary:
        "A number with its label and an optional detail line. It is a focus stop so the D-pad can read it; the value comes written by the plugin, in its own unit and language. `change` adds how the number moved, with an up or down mark.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Rest", render: metrics },
            { label: "Focused", focus: ".sh-metric", render: metrics },
          ],
        },
      ],
      examples: [
        {
          title: "Show a number",
          code: `import { ShMetric } from "@shelveslabs/ui/charts";

<ShMetric label="Total play time" value="38 h" detail="Last 30 days" />;`,
        },
        {
          title: "Show how a number moved",
          code: `import { ShMetric } from "@shelveslabs/ui/charts";

<ShMetric
  label="Play time"
  value="38 h"
  change={{ direction: "up", text: "+6 h on last month", good: true, directionText: "Up" }}
/>;`,
        },
      ],
    },
    {
      name: "ShColumnChart",
      entry: "./charts",
      summary:
        "A series as columns. A full column stands for the largest value, or for `max` when given. Each column is a focus stop and shows its value while focused. `parts` stacks tones inside a column and `trend` draws a line over the columns.",
      panels: [
        {
          surface: "page",
          states: [
            {
              label: "Rest",
              render: () => <ShColumnChart label="Play time per day" columns={week} />,
            },
            {
              label: "Focused on a column",
              focus: ".sh-column-chart__column:nth-child(6)",
              render: () => <ShColumnChart label="Play time per day" columns={week} />,
            },
            {
              label: "Fixed scale (`max`)",
              render: () => <ShColumnChart label="Play time per day" columns={week} max={300} />,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Chart a week",
          code: `import { ShColumnChart } from "@shelveslabs/ui/charts";

const days = [
  { id: "mon", label: "Mon", value: 42, valueText: "42 min" },
  { id: "tue", label: "Tue", value: 95, valueText: "1 h 35 min" },
];

<ShColumnChart label="Play time per day" columns={days} max={120} />;`,
        },
        {
          title: "Stack parts in a column",
          code: `import { ShColumnChart } from "@shelveslabs/ui/charts";

<ShColumnChart
  label="Play time per day"
  legend={[{ tone: "accent", label: "Games" }, { tone: "info", label: "Apps" }]}
  columns={[
    {
      id: "mon",
      label: "Mon",
      value: 100,
      valueText: "1 h 40 min",
      parts: [{ tone: "accent", value: 70 }, { tone: "info", value: 30 }],
      trend: 80,
    },
  ]}
/>;`,
        },
      ],
    },
    {
      name: "ShBarList",
      entry: "./charts",
      summary:
        "One line per item, with its share as a bar on the slider's track, its value and a separate `meta` text. A bar can take a tone, such as a reading over or under a limit. Each line is a focus stop.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Rest", render: bars },
            {
              label: "Focused on a line",
              focus: ".sh-bar-list__item:nth-child(2)",
              render: bars,
            },
            { label: "Tone by limit", render: toned },
            { label: "Lines that open", focus: ".sh-bar-list__item", render: opens },
          ],
        },
      ],
      examples: [
        {
          title: "Rank items by value",
          code: `import { ShBarList } from "@shelveslabs/ui/charts";

<ShBarList
  label="Time per game"
  ranked
  items={[
    { id: "a", label: "Starfall", value: 1320, valueText: "22 h", meta: "31 sessions" },
    { id: "b", label: "Mossy Depths", value: 780, valueText: "13 h", meta: "18 sessions" },
  ]}
/>;`,
        },
        {
          title: "Color bars by a limit",
          code: `import { ShBarList } from "@shelveslabs/ui/charts";

<ShBarList
  label="Frame time"
  items={[
    { id: "a", label: "Home", value: 9, valueText: "9 ms", tone: "ok" },
    { id: "b", label: "Store", value: 41, valueText: "41 ms", tone: "danger" },
  ]}
/>;`,
        },
      ],
    },
    {
      name: "ShMeter",
      entry: "./charts",
      summary:
        "A bar split into toned segments, with a legend naming each one and its value, so no segment depends on color alone. The whole is the sum of the segments, or `total` when given.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Segments of different tones", render: meter },
            { label: "Nearly full, in red", render: full },
          ],
        },
      ],
      examples: [
        {
          title: "Show how a whole is shared",
          code: `import { ShMeter } from "@shelveslabs/ui/charts";

<ShMeter
  label="Storage"
  segments={[
    { id: "games", label: "Games", value: 180, valueText: "180 GB", tone: "accent" },
    { id: "free", label: "Free", value: 52, valueText: "52 GB", tone: "neutral" },
  ]}
/>;`,
        },
      ],
    },
    {
      name: "ShTrendChart",
      entry: "./charts",
      summary:
        "A series as a line over the axis, with an area under it when asked. Each point is a focus stop that shows its value. `ShColumnChart` also stacks parts and draws a trend, and `ShMetric` shows a change.",
      panels: [
        {
          surface: "page",
          states: [
            {
              label: "Line with area",
              render: () => <ShTrendChart label="Frame time" points={week} area />,
            },
            { label: "Stacked columns with a trend", render: stacked },
            {
              label: "A month that opens its days",
              focus: ".sh-column-chart__column:nth-child(2)",
              render: month,
            },
            { label: "Change", render: changes },
          ],
        },
      ],
      examples: [
        {
          title: "Draw a trend line",
          code: `import { ShTrendChart } from "@shelveslabs/ui/charts";

const points = [
  { id: "mon", label: "Mon", value: 42, valueText: "42 ms" },
  { id: "tue", label: "Tue", value: 95, valueText: "95 ms" },
];

<ShTrendChart label="Frame time" points={points} area />;`,
        },
      ],
    },
    {
      name: "ShLevelIndicator",
      with: ["ShLevelMeter"],
      entry: "./charts",
      client: "The client's battery icon and microphone meter",
      summary:
        "A level drawn as a battery: body, tip and a fill in its share, green, or yellow when low, with a bolt while charging. `ShLevelMeter` is a live level in segments lit up to it. `ShMeter` with `title` and `totalText` makes a usage line.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Levels",
              inset: true,
              render: () => (
                <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
                  <ShLevelIndicator level={0.8} label="Battery" text="80%" />
                  <ShLevelIndicator level={0.15} label="Controller" text="15%" />
                  <ShLevelIndicator level={0.5} label="Headset" charging />
                  <ShLevelMeter level={0.9} label="Microphone" />
                </div>
              ),
            },
            {
              label: "Usage line",
              inset: true,
              render: () => (
                <ShMeter
                  label="Storage"
                  title="Internal storage"
                  totalText="208 GB of 256 GB"
                  legend={false}
                  total={256}
                  segments={[
                    { id: "used", label: "Used", value: 208, valueText: "208 GB", tone: "accent" },
                  ]}
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show a battery level",
          code: `import { ShLevelIndicator, ShLevelMeter } from "@shelveslabs/ui/charts";

<ShLevelIndicator level={0.8} label="Battery" text="80%" />;
<ShLevelIndicator level={0.5} label="Headset" charging />;
<ShLevelMeter level={0.9} label="Microphone" />;`,
        },
        {
          title: "Show a usage line",
          code: `import { ShMeter } from "@shelveslabs/ui/charts";

<ShMeter
  label="Storage"
  title="Internal storage"
  totalText="208 GB of 256 GB"
  legend={false}
  total={256}
  segments={[{ id: "used", label: "Used", value: 208, valueText: "208 GB", tone: "accent" }]}
/>;`,
        },
      ],
    },
  ],
};
