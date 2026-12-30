import type { CSSProperties, ReactElement, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { progressShare } from "../kernel";

const share = (value: number, max: number) =>
  ({ "--sh-share": `${progressShare(value, max)[1]}%` }) as CSSProperties;

const most = (values: ReadonlyArray<number>) => Math.max(0, ...values);

/** How a {@link ShMetric} moved, written by the caller. */
export interface ShMetricChange {
  /** Which way the arrow points. */
  direction: "up" | "down" | "flat";
  /** The change as written ("+12% on last week"). */
  text: ReactNode;
  /** Whether the change is good news; neutral when not said. */
  good?: boolean;
  /** The direction in words for assistive technology ("Up"). */
  directionText: string;
}

/** Props of {@link ShMetric}. */
export interface ShMetricProps {
  /** What the number measures. */
  label: ReactNode;
  /** The number as the caller writes it. */
  value: ReactNode;
  /** A line under the number, such as the period it covers. */
  detail?: ReactNode;
  /** How the number moved; no change line without it. */
  change?: ShMetricChange;
}

const MARKS = { up: "▲", down: "▼", flat: "–" };

/** A number with its label on the row panel; a focus stop, so the D-pad reads it. */
export function ShMetric(p: ShMetricProps) {
  const c = p.change;
  return (
    <ShFocusable className="sh-metric" focusable>
      <span className="sh-metric__label">{p.label}</span>
      <span className="sh-metric__value">{p.value}</span>
      {c ? (
        <span
          className="sh-metric__change"
          data-sh-tone={c.good === undefined ? undefined : c.good ? "ok" : "danger"}
        >
          <span aria-hidden="true">{MARKS[c.direction]}</span>
          <span className="sh-sr-only">{c.directionText}</span>
          {c.text}
        </span>
      ) : null}
      {p.detail ? <span className="sh-metric__detail">{p.detail}</span> : null}
    </ShFocusable>
  );
}

/** One value of a chart: its label, the number and the number as the caller writes it. */
export interface ShChartValue {
  /** Stable key of the value. */
  id: string;
  /** Name of the value, shown under its bar or point. */
  label: ReactNode;
  /** The number that sets the bar's height or length; negative values count as 0. */
  value: number;
  /** The number as the caller writes it, shown while the value has focus. */
  valueText: ReactNode;
}

/** One column of a {@link ShColumnChart}, optionally split into toned parts and carrying a point of the trend line. */
export interface ShColumn extends ShChartValue {
  /** The column split into parts stacked from the bottom, each a share of `value`. */
  parts?: ReadonlyArray<{ tone: ShTone; value: number }>;
  /** This column's point of the trend line. */
  trend?: number;
  /** What the column stands for in words, for assistive technology, where its label is short or
   *  empty ("December 2"). */
  name?: string;
}

/** The tones a series part, a segment or a dot may take. */
export type ShTone = "neutral" | "accent" | "info" | "ok" | "warning" | "danger";

/** A legend line: a tone and what it stands for. */
export interface ShLegendItem {
  /** The tone the legend line stands for. */
  tone: ShTone;
  /** What the tone means. */
  label: ReactNode;
}

function Legend(p: { items?: ReadonlyArray<ShLegendItem>; line?: ReactNode }) {
  return (
    <ul className="sh-meter__legend">
      {p.items?.map((item, at) => (
        <li key={at} className="sh-meter__item">
          <span className="sh-meter__dot" data-sh-tone={item.tone} aria-hidden="true" />
          <span className="sh-meter__label">{item.label}</span>
        </li>
      ))}
      {p.line ? (
        <li className="sh-meter__item">
          <span className="sh-chart__line-mark" aria-hidden="true" />
          <span className="sh-meter__label">{p.line}</span>
        </li>
      ) : null}
    </ul>
  );
}

// The points of a line over `count` equal slots, in a 100 by 100 box, the top at `max`.
function linePoints(values: ReadonlyArray<number>, max: number): string {
  const slot = 100 / Math.max(1, values.length);
  return values
    .map((v, at) => {
      const y = 100 - (max > 0 ? Math.min(1, Math.max(0, v / max)) : 0) * 100;
      return `${(at + 0.5) * slot},${Math.round(y * 10) / 10}`;
    })
    .join(" ");
}

/** Props of {@link ShColumnChart}. */
export interface ShColumnChartProps {
  /** The columns, left to right. */
  columns: ReadonlyArray<ShColumn>;
  /** Names the parts' tones, under the chart. */
  legend?: ReadonlyArray<ShLegendItem>;
  /** Names the trend line, at the legend's end, while the chart draws one. */
  trendLabel?: ReactNode;
  /** A on a column, with its id; the columns are then buttons. */
  onActivate?: (id: string) => void;
  /** Footer text of the A button when `onActivate` is set. */
  okLabel?: string;
  /** The value a full column stands for; the tallest value by default. */
  max?: number;
  /** Accessible name of the chart. */
  label: string;
}

// Where a column sits in its chart, from 0 to 1: a value wider than its column stays in the chart.
const placeOf = (at: number, count: number) =>
  ({ "--sh-at": count > 1 ? at / (count - 1) : 0.5 }) as CSSProperties;

// A column that acts is named by what it stands for, then its value; one that only shows is read by
// its texts.
function nameOf(c: ShColumn, acts: boolean): string | undefined {
  const name = c.name ?? (acts ? c.label : "");
  return name && typeof name === "string" ? `${name}: ${c.valueText}` : undefined;
}

function Column(p: { column: ShColumn; max: number; chart: ShColumnChartProps; place: number }) {
  const { column: c, chart } = p;
  const { onActivate } = chart;
  const act = onActivate && { onActivate: () => onActivate(c.id), okLabel: chart.okLabel };
  return (
    <ShFocusable
      className="sh-column-chart__column"
      style={placeOf(p.place, chart.columns.length)}
      role={act ? "button" : "listitem"}
      aria-label={nameOf(c, Boolean(act))}
      focusable
      {...act}
    >
      <span className="sh-column-chart__value">{c.valueText}</span>
      <span className="sh-column-chart__plot">
        <span className="sh-column-chart__bar" style={share(c.value, p.max)}>
          {c.parts?.map((part, at) => (
            <span
              key={at}
              className="sh-column-chart__part"
              data-sh-tone={part.tone}
              style={share(part.value, c.value)}
            />
          ))}
        </span>
      </span>
      <span className="sh-column-chart__label">{c.label}</span>
    </ShFocusable>
  );
}

const TrendLine = (p: { values: ReadonlyArray<number>; max: number }) => (
  <svg
    className="sh-chart-line"
    viewBox="0 0 100 100"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <polyline points={linePoints(p.values, p.max)} />
  </svg>
);

const trendOf = (columns: ReadonlyArray<ShColumn>) =>
  columns.every((c) => typeof c.trend === "number")
    ? columns.map((c) => c.trend as number)
    : undefined;

function withLegend(chart: ReactElement, items?: ReadonlyArray<ShLegendItem>, line?: ReactNode) {
  if (!items?.length && !line) return chart;
  return (
    <div className="sh-chart">
      {chart}
      <Legend items={items} line={line} />
    </div>
  );
}

/** One series as columns in the accent, each a focus stop that shows its value while focused. */
export function ShColumnChart(p: ShColumnChartProps) {
  const trend = trendOf(p.columns);
  const max = p.max ?? most([...p.columns.map((c) => c.value), ...(trend ?? [])]);
  const chart = (
    <ShFocusable
      className="sh-column-chart"
      role={p.onActivate ? "group" : "list"}
      aria-label={p.label}
      flow="horizontal"
    >
      {p.columns.map((c, at) => (
        <Column key={c.id} column={c} max={max} chart={p} place={at} />
      ))}
      {trend ? <TrendLine values={trend} max={max} /> : null}
    </ShFocusable>
  );
  return withLegend(chart, p.legend, trend && p.trendLabel);
}

/** Props of {@link ShTrendChart}. */
export interface ShTrendChartProps {
  /** The points, left to right, evenly spaced; `name` as in a column. */
  points: ReadonlyArray<ShChartValue & Pick<ShColumn, "name">>;
  /** The value at the top of the chart; the largest point by default. */
  max?: number;
  /** Fills under the line. */
  area?: boolean;
  /** Accessible name of the chart. */
  label: string;
}

function pointName(pt: ShTrendChartProps["points"][number]): string | undefined {
  const name = pt.name ?? pt.label;
  return typeof name === "string" ? `${name}: ${pt.valueText}` : undefined;
}

/** One series as a line over the axis, each point a focus stop that shows its value. */
export function ShTrendChart(p: ShTrendChartProps) {
  const values = p.points.map((pt) => pt.value);
  const max = p.max ?? most(values);
  const line = linePoints(values, max);
  const slot = 100 / Math.max(1, values.length);
  return (
    <ShFocusable className="sh-trend-chart" role="list" aria-label={p.label} flow="horizontal">
      <svg
        className="sh-chart-line"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {p.area && values.length ? (
          <polygon
            className="sh-chart-line__area"
            points={`${slot / 2},100 ${line} ${100 - slot / 2},100`}
          />
        ) : null}
        <polyline points={line} />
      </svg>
      {p.points.map((pt, at) => (
        <ShFocusable
          key={pt.id}
          className="sh-column-chart__column"
          style={placeOf(at, p.points.length)}
          role="listitem"
          aria-label={pointName(pt)}
          focusable
        >
          <span className="sh-column-chart__value">{pt.valueText}</span>
          <span className="sh-column-chart__plot">
            <span className="sh-trend-chart__point" style={share(pt.value, max)} />
          </span>
          <span className="sh-column-chart__label">{pt.label}</span>
        </ShFocusable>
      ))}
    </ShFocusable>
  );
}

/** One line of a {@link ShBarList}: a value with its label, an optional bar tone and art. */
export interface ShBarListItem extends ShChartValue {
  /** Text at the end of the line, such as a share or a count. */
  meta?: ReactNode;
  /** Colors the bar, as a reading over or under a limit; the accent by default. */
  tone?: ShTone;
  /** An art box or an icon at the line's start. */
  art?: ReactNode;
  /** A on the line, which is then a button; not on text lines. */
  onActivate?: () => void;
  /** Y on the line, usually its menu; not on text lines. */
  onOptions?: () => void;
}

/** Props of {@link ShBarList}. */
export interface ShBarListProps {
  /** The lines, in the order they are drawn. */
  items: ReadonlyArray<ShBarListItem>;
  /** The value a full bar stands for; the largest value by default. */
  max?: number;
  /** Accessible name of the list. */
  label: string;
  /** Leads each line with its place from 1. */
  ranked?: boolean;
  /** `text` draws the lines as text, never stops, where `stops` (the default) makes each a stop. */
  lines?: "stops" | "text";
  /** With text lines: the list is one stop that runs it, and no stop without it. */
  onActivate?: () => void;
  /** Footer text of the A button when `onActivate` is set, on the list or on a line. */
  okLabel?: string;
  /** Footer text of the Y button on the lines with `onOptions`. */
  optionsLabel?: string;
}

function BarLine(p: { item: ShBarListItem; max: number; place?: number }) {
  const { item } = p;
  const lead = p.place !== undefined || item.art;
  return (
    <>
      {lead ? (
        <span className="sh-bar-list__lead">
          {p.place === undefined ? null : (
            <span className="sh-bar-list__place" aria-hidden="true">
              {p.place}
            </span>
          )}
          {item.art}
        </span>
      ) : null}
      <span className="sh-bar-list__head">
        <span className="sh-bar-list__label">{item.label}</span>
        {item.meta ? <span className="sh-bar-list__meta">{item.meta}</span> : null}
        <span className="sh-bar-list__value">{item.valueText}</span>
      </span>
      <span className="sh-bar-list__track">
        <span
          className="sh-bar-list__bar"
          style={share(item.value, p.max)}
          data-sh-tone={item.tone}
        />
      </span>
    </>
  );
}

// What A and Y do on a line, each with its footer text only where it does something.
const lineActions = (item: ShBarListItem, list: ShBarListProps) => ({
  onActivate: item.onActivate,
  okLabel: item.onActivate && list.okLabel,
  onOptions: item.onOptions,
  optionsLabel: item.onOptions && list.optionsLabel,
});

// In a list with lines that act, a line that only shows is a group beside those buttons.
const roleOf = (item: ShBarListItem, acts: boolean) => {
  if (item.onActivate) return "button";
  return acts ? "group" : "listitem";
};

function Line(p: {
  item: ShBarListItem;
  list: ShBarListProps;
  acts: boolean;
  children: ReactNode;
}) {
  const { item, list } = p;
  const line = {
    className: "sh-bar-list__item",
    role: "listitem",
    "data-sh-lead": list.ranked || item.art ? "true" : undefined,
  };
  if (list.lines === "text") return <div {...line}>{p.children}</div>;
  return (
    <ShFocusable {...line} role={roleOf(item, p.acts)} focusable {...lineActions(item, list)}>
      {p.children}
    </ShFocusable>
  );
}

function BarLines(p: ShBarListProps & { max: number; acts: boolean }) {
  const lines = p.items.map((item, at) => (
    <Line key={item.id} item={item} list={p} acts={p.acts}>
      <BarLine item={item} max={p.max} place={p.ranked ? at + 1 : undefined} />
    </Line>
  ));
  return <>{lines}</>;
}

/** One line per item, its share as a bar on the slider's track: each line a focus stop, or with
 *  text lines the list one stop at most, so the D-pad moves past it. A line may act on A and Y. */
export function ShBarList(p: ShBarListProps) {
  const max = p.max ?? most(p.items.map((i) => i.value));
  const text = p.lines === "text";
  const acts = !text && p.items.some((item) => item.onActivate);
  const action = text ? { onActivate: p.onActivate, okLabel: p.okLabel } : {};
  return (
    <ShFocusable
      className="sh-bar-list"
      role={acts ? "group" : "list"}
      aria-label={p.label}
      flow={text ? undefined : "vertical"}
      {...action}
    >
      <BarLines {...p} max={max} acts={acts} />
    </ShFocusable>
  );
}

/** One segment of a {@link ShMeter}; its width is its share of the total. */
export interface ShMeterSegment extends ShChartValue {
  /** The segment's tone; neutral when absent. */
  tone?: ShTone;
}

/** Props of {@link ShMeter}. */
export interface ShMeterProps {
  /** The segments, left to right. */
  segments: ReadonlyArray<ShMeterSegment>;
  /** A head line over the bar: the title, and the whole at its end ("12 GB of 64 GB"). */
  title?: ReactNode;
  /** The whole as the caller writes it, at the end of the head line. */
  totalText?: ReactNode;
  /** Leaves the legend out, when the title already names the one segment. */
  legend?: false;
  /** The whole the segments are shares of; their sum by default. */
  total?: number;
  /** Accessible name of the meter. */
  label: string;
}

/** A bar split into toned segments, with a legend that names each one and its value, so no
 *  segment is told by color alone. */
export function ShMeter(p: ShMeterProps) {
  const total = p.total ?? p.segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  return (
    <div className="sh-meter" role="group" aria-label={p.label}>
      {p.title || p.totalText ? (
        <span className="sh-bar-list__head">
          <span className="sh-bar-list__label">{p.title}</span>
          <span className="sh-bar-list__value">{p.totalText}</span>
        </span>
      ) : null}
      <span className="sh-meter__bar" aria-hidden="true">
        {p.segments.map((s) => (
          <span
            key={s.id}
            className="sh-meter__part"
            data-sh-tone={s.tone ?? "neutral"}
            style={share(s.value, total)}
          />
        ))}
      </span>
      {p.legend === false ? null : (
        <ul className="sh-meter__legend">
          {p.segments.map((s) => (
            <li key={s.id} className="sh-meter__item">
              <span
                className="sh-meter__dot"
                data-sh-tone={s.tone ?? "neutral"}
                aria-hidden="true"
              />
              <span className="sh-meter__label">{s.label}</span>
              <span className="sh-meter__value">{s.valueText}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
