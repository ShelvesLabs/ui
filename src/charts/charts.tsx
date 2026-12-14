import type { CSSProperties, ReactNode } from "react";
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

function Legend(p: { items?: ReadonlyArray<ShLegendItem> }) {
  if (!p.items?.length) return null;
  return (
    <ul className="sh-meter__legend">
      {p.items.map((item, at) => (
        <li key={at} className="sh-meter__item">
          <span className="sh-meter__dot" data-sh-tone={item.tone} aria-hidden="true" />
          <span className="sh-meter__label">{item.label}</span>
        </li>
      ))}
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
  /** The value a full column stands for; the tallest value by default. */
  max?: number;
  /** Accessible name of the chart. */
  label: string;
}

/** One series as columns in the accent, each a focus stop that shows its value while focused. */
export function ShColumnChart(p: ShColumnChartProps) {
  const trend = p.columns.every((c) => typeof c.trend === "number")
    ? p.columns.map((c) => c.trend as number)
    : undefined;
  const max = p.max ?? most([...p.columns.map((c) => c.value), ...(trend ?? [])]);
  const chart = (
    <ShFocusable className="sh-column-chart" role="list" aria-label={p.label} flow="horizontal">
      {p.columns.map((c) => (
        <ShFocusable key={c.id} className="sh-column-chart__column" role="listitem" focusable>
          <span className="sh-column-chart__value">{c.valueText}</span>
          <span className="sh-column-chart__plot">
            <span className="sh-column-chart__bar" style={share(c.value, max)}>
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
      ))}
      {trend ? (
        <svg
          className="sh-chart-line"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polyline points={linePoints(trend, max)} />
        </svg>
      ) : null}
    </ShFocusable>
  );
  return p.legend?.length ? (
    <div className="sh-chart">
      {chart}
      <Legend items={p.legend} />
    </div>
  ) : (
    chart
  );
}

/** Props of {@link ShTrendChart}. */
export interface ShTrendChartProps {
  /** The points, left to right, evenly spaced. */
  points: ReadonlyArray<ShChartValue>;
  /** The value at the top of the chart; the largest point by default. */
  max?: number;
  /** Fills under the line. */
  area?: boolean;
  /** Accessible name of the chart. */
  label: string;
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
      {p.points.map((pt) => (
        <ShFocusable
          key={pt.id}
          className="sh-column-chart__column"
          role="listitem"
          aria-label={typeof pt.label === "string" ? `${pt.label}: ${pt.valueText}` : undefined}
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
  /** Footer text of the A button when `onActivate` is set. */
  okLabel?: string;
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

function Line(p: { text: boolean; lead: boolean; children: ReactNode }) {
  const line = {
    className: "sh-bar-list__item",
    role: "listitem",
    "data-sh-lead": p.lead ? "true" : undefined,
  };
  if (p.text) return <div {...line}>{p.children}</div>;
  return (
    <ShFocusable {...line} focusable>
      {p.children}
    </ShFocusable>
  );
}

function BarLines(p: ShBarListProps & { max: number }) {
  const text = p.lines === "text";
  const lines = p.items.map((item, at) => (
    <Line key={item.id} text={text} lead={Boolean(p.ranked || item.art)}>
      <BarLine item={item} max={p.max} place={p.ranked ? at + 1 : undefined} />
    </Line>
  ));
  return <>{lines}</>;
}

/** One line per item, its share as a bar on the slider's track: each line a focus stop, or with
 *  text lines the list one stop at most, so the D-pad moves past it. */
export function ShBarList(p: ShBarListProps) {
  const max = p.max ?? most(p.items.map((i) => i.value));
  const text = p.lines === "text";
  const action = text ? { onActivate: p.onActivate, okLabel: p.okLabel } : {};
  return (
    <ShFocusable
      className="sh-bar-list"
      role="list"
      aria-label={p.label}
      flow={text ? undefined : "vertical"}
      {...action}
    >
      <BarLines {...p} max={max} />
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
