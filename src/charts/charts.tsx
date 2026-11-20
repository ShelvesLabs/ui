import type { CSSProperties, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { progressShare } from "../kernel";

const share = (value: number, max: number) =>
  ({ "--sh-share": `${progressShare(value, max)[1]}%` }) as CSSProperties;

const most = (values: ReadonlyArray<number>) => Math.max(0, ...values);

export interface ShMetricProps {
  label: ReactNode;
  /** The number as the caller writes it. */
  value: ReactNode;
  detail?: ReactNode;
}

/** A number with its label on the row panel; a focus stop, so the D-pad reads it. */
export function ShMetric(p: ShMetricProps) {
  return (
    <ShFocusable className="sh-metric" focusable>
      <span className="sh-metric__label">{p.label}</span>
      <span className="sh-metric__value">{p.value}</span>
      {p.detail ? <span className="sh-metric__detail">{p.detail}</span> : null}
    </ShFocusable>
  );
}

/** One value of a chart: its label, the number and the number as the caller writes it. */
export interface ShChartValue {
  id: string;
  label: ReactNode;
  value: number;
  valueText: ReactNode;
}

export interface ShColumnChartProps {
  columns: ReadonlyArray<ShChartValue>;
  /** The value a full column stands for; the tallest value by default. */
  max?: number;
  /** Accessible name of the chart. */
  label: string;
}

/** One series as columns in the accent, each a focus stop that shows its value while focused. */
export function ShColumnChart(p: ShColumnChartProps) {
  const max = p.max ?? most(p.columns.map((c) => c.value));
  return (
    <ShFocusable className="sh-column-chart" role="list" aria-label={p.label} flow="horizontal">
      {p.columns.map((c) => (
        <ShFocusable key={c.id} className="sh-column-chart__column" role="listitem" focusable>
          <span className="sh-column-chart__value">{c.valueText}</span>
          <span className="sh-column-chart__plot">
            <span className="sh-column-chart__bar" style={share(c.value, max)} />
          </span>
          <span className="sh-column-chart__label">{c.label}</span>
        </ShFocusable>
      ))}
    </ShFocusable>
  );
}

export interface ShBarListItem extends ShChartValue {
  meta?: ReactNode;
}

export interface ShBarListProps {
  items: ReadonlyArray<ShBarListItem>;
  /** The value a full bar stands for; the largest value by default. */
  max?: number;
  /** Accessible name of the list. */
  label: string;
}

/** One line per item, its share as a bar on the slider's track; each line a focus stop. */
export function ShBarList(p: ShBarListProps) {
  const max = p.max ?? most(p.items.map((i) => i.value));
  return (
    <ShFocusable className="sh-bar-list" role="list" aria-label={p.label} flow="vertical">
      {p.items.map((item) => (
        <ShFocusable key={item.id} className="sh-bar-list__item" role="listitem" focusable>
          <span className="sh-bar-list__head">
            <span className="sh-bar-list__label">{item.label}</span>
            {item.meta ? <span className="sh-bar-list__meta">{item.meta}</span> : null}
            <span className="sh-bar-list__value">{item.valueText}</span>
          </span>
          <span className="sh-bar-list__track">
            <span className="sh-bar-list__bar" style={share(item.value, max)} />
          </span>
        </ShFocusable>
      ))}
    </ShFocusable>
  );
}

export interface ShMeterSegment extends ShChartValue {
  tone?: "neutral" | "accent" | "info" | "ok" | "warning" | "danger";
}

export interface ShMeterProps {
  segments: ReadonlyArray<ShMeterSegment>;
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
      <ul className="sh-meter__legend">
        {p.segments.map((s) => (
          <li key={s.id} className="sh-meter__item">
            <span className="sh-meter__dot" data-sh-tone={s.tone ?? "neutral"} aria-hidden="true" />
            <span className="sh-meter__label">{s.label}</span>
            <span className="sh-meter__value">{s.valueText}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
