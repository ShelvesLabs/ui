import { useState } from "react";
import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShButton, ShChip } from "../controls";
import { ShDropdownChip } from "../choice";
import type { ShChoiceOption } from "../choice";

/** Log levels; a host logger's `warn` maps to `warning`. */
export type ShLogLevel = "debug" | "info" | "warning" | "error";

/** One named part of an expanded line's detail. */
export interface ShLogDetailField {
  /** Unique key within the detail. */
  key: string;
  /** The part's name. */
  label: ReactNode;
  /** The part's value. */
  value: ReactNode;
}

/** Structured detail shown when a line is expanded (A on the line). */
export interface ShLogDetail {
  /** First line ("get_sync_folder failed after 3 ms"). */
  summary?: ReactNode;
  /** Named parts of the detail, in the caller's words. */
  fields?: ReadonlyArray<ShLogDetailField>;
}

/** Props of {@link ShLogLine}. */
export interface ShLogLineProps {
  /** Sets the line's tone and the default level text. */
  level: ShLogLevel;
  /** Visible level text; defaults to the level in capitals (INFO, WARNING...). */
  levelLabel?: string;
  /** Where the line came from, in the caller's words. */
  source: string;
  /** The line's text, in monospace. */
  message: ReactNode;
  /** The time, formatted by the caller. */
  time: ReactNode;
  /** What the line shows when expanded; without it the line cannot expand. */
  detail?: ShLogDetail;
  /** Shows `detail` under the line. */
  expanded?: boolean;
  /** A on the line; only lines with `detail` can expand. */
  onToggle?: () => void;
  /** Buttons under the expanded detail (Copy entry, Copy last 200 lines...). */
  actions?: ReactNode;
}

function LogDetail(p: { detail: ShLogDetail; level: ShLogLevel; actions?: ReactNode }) {
  return (
    <div className="sh-log__expanded">
      <div className="sh-log__detail" data-sh-level={p.level}>
        {p.detail.summary ? <div className="sh-log__summary">{p.detail.summary}</div> : null}
        {p.detail.fields?.length ? (
          <dl className="sh-log__fields">
            {p.detail.fields.map((f) => (
              <div key={f.key} className="sh-log__field">
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      {p.actions ? (
        <ShFocusable className="sh-log__actions" flow="horizontal">
          {p.actions}
        </ShFocusable>
      ) : null}
    </div>
  );
}

/** One log line: level tag (text, not only color), source tag, monospaced message, time. */
export function ShLogLine(p: ShLogLineProps) {
  const expandable = Boolean(p.detail);
  const expanded = expandable && Boolean(p.expanded);
  return (
    <div
      className="sh-log"
      data-sh-level={p.level}
      data-sh-expanded={expanded ? "true" : undefined}
    >
      <ShFocusable
        className="sh-log__line sh-row"
        focusable
        onActivate={expandable ? p.onToggle : undefined}
        aria-expanded={expandable ? expanded : undefined}
      >
        <span className="sh-log__level" data-sh-level={p.level}>
          {p.levelLabel ?? p.level.toUpperCase()}
        </span>
        <span className="sh-log__source">{p.source}</span>
        <span className="sh-log__message">{p.message}</span>
        <span className="sh-log__time">{p.time}</span>
      </ShFocusable>
      {expanded && p.detail ? (
        <LogDetail detail={p.detail} level={p.level} actions={p.actions} />
      ) : null}
    </div>
  );
}

/** One line of the log, as {@link ShLogView} takes it. */
export interface ShLogEntry {
  /** Unique and stable; the expanded state is kept by it. */
  id: string;
  /** The line's level. */
  level: ShLogLevel;
  /** Where the line came from, in the caller's words. */
  source: string;
  /** The line's text. */
  message: ReactNode;
  /** The time, formatted by the caller. */
  time: ReactNode;
  /** What the line belongs to, in the caller's words (a plugin, a module), for the scope filter. */
  scope?: string;
  /** What the line shows when expanded. */
  detail?: ShLogDetail;
}

/** A filter choice; `match` lists the levels or sources it keeps (absent = all). */
export interface ShLogFilterOption extends ShChoiceOption {
  /** The values it keeps; absent, it keeps all. */
  match?: ReadonlyArray<string>;
}

/** The criteria of {@link filterLogEntries}; each one given must pass. */
export interface ShLogFilter {
  /** Keeps the entries whose level is listed. */
  levels?: ReadonlyArray<string>;
  /** Keeps the entries whose source is listed. */
  sources?: ReadonlyArray<string>;
  /** Keeps the entries of this scope. */
  scope?: string;
}

/** Keeps the entries that pass every given criterion; order is preserved. */
export function filterLogEntries<E extends ShLogEntry>(
  entries: ReadonlyArray<E>,
  f: ShLogFilter,
): E[] {
  return entries.filter(
    (e) =>
      (!f.levels || f.levels.includes(e.level)) &&
      (!f.sources || f.sources.includes(e.source)) &&
      (!f.scope || e.scope === f.scope),
  );
}

function matchOf(
  options: ReadonlyArray<ShLogFilterOption>,
  value: string,
): ReadonlyArray<string> | undefined {
  return options.find((o) => o.value === value)?.match;
}

/** The scope the view shows, as a chip. */
export interface ShLogScopeFilter {
  /** The scope's id, as in `ShLogEntry.scope`. */
  id: string;
  /** The scope's name, shown on the chip. */
  label: ReactNode;
  /** Drawn on the chip; without it, no icon. */
  icon?: ReactNode;
  /** Accessible name of the remove action ("Show every line"). */
  removeLabel: string;
}

/** The first `size` matching lines and a button that draws `size` more; the counter still counts
 *  every match. A button, not scrolling, because the D-pad reaches only lines that are drawn. */
export interface ShLogWindow {
  /** How many lines are drawn at first and per press of the button; at least 1. */
  size: number;
  /** The button's text for the matching lines not drawn yet ("Show 4,800 more lines"). */
  moreLabel: (hidden: number) => ReactNode;
}

/** Props of {@link ShLogView}. */
export interface ShLogViewProps {
  /** Every line, in display order; the view filters them. */
  entries: ReadonlyArray<ShLogEntry>;
  /** The choices of the level picker, each with the levels it keeps. */
  levelOptions: ReadonlyArray<ShLogFilterOption>;
  /** The chosen level option's value. */
  level: string;
  /** Called with the value the user chose. */
  onLevelChange: (value: string) => void;
  /** The choices of the source picker, each with the sources it keeps. */
  sourceOptions: ReadonlyArray<ShLogFilterOption>;
  /** The chosen source option's value. */
  source: string;
  /** Called with the value the user chose. */
  onSourceChange: (value: string) => void;
  /** Titles of the two pickers. */
  levelMenuTitle: string;
  /** Title of the source picker. */
  sourceMenuTitle: string;
  /** The scope filter, shown as a chip while it applies; removable only with `onClearScope`. */
  scope?: ShLogScopeFilter | null;
  /** Called when the scope chip is removed; without it the chip has no remove button. */
  onClearScope?: () => void;
  /** Counter text, e.g. (3, 142) => "3 of 142 · live" or "142 lines · live". */
  countText: (shown: number, total: number) => ReactNode;
  /** Lines in the whole log; defaults to `entries.length`. */
  totalCount?: number;
  /** Controlled expanded line; uncontrolled when undefined. */
  expandedId?: string | null;
  /** Called with the id of the line that is now expanded, or `null` when none is. */
  onExpandedChange?: (id: string | null) => void;
  /** Buttons under an expanded line. */
  entryActions?: (entry: ShLogEntry) => ReactNode;
  /** Visible level texts; a level without one shows its name in capitals. */
  levelLabels?: Partial<Record<ShLogLevel, string>>;
  /** Shown when no line passes the filters. */
  emptyText?: ReactNode;
  /** Accessible name of the log. */
  ariaLabel?: string;
  /** Without it, every matching line is drawn. */
  lineWindow?: ShLogWindow;
}

function useExpanded(p: ShLogViewProps): [string | null, (id: string) => void] {
  const [inner, setInner] = useState<string | null>(null);
  const current = p.expandedId !== undefined ? p.expandedId : inner;
  const toggle = (id: string) => {
    const next = current === id ? null : id;
    if (p.expandedId === undefined) setInner(next);
    p.onExpandedChange?.(next);
  };
  return [current, toggle];
}

// How many matching lines the window draws, and the button's action that draws more.
function useLineWindow(w: ShLogWindow | undefined): [number, () => void] {
  const [pages, setPages] = useState(1);
  const size = w ? Math.max(1, Math.floor(w.size)) : Number.POSITIVE_INFINITY;
  return [size * pages, () => setPages((n) => n + 1)];
}

// The active scope filter: always shown while it applies, removable when it can be cleared.
function ScopeChip(p: { scope: ShLogScopeFilter; onClear?: () => void }) {
  return p.onClear ? (
    <ShChip
      icon={p.scope.icon}
      label={p.scope.label}
      selected
      onRemove={p.onClear}
      removeLabel={p.scope.removeLabel}
    />
  ) : (
    <ShChip icon={p.scope.icon} label={p.scope.label} selected />
  );
}

function LogToolbar(p: ShLogViewProps & { shown: number }) {
  return (
    <ShFocusable className="sh-log-view__toolbar" flow="horizontal">
      {p.scope ? <ScopeChip scope={p.scope} onClear={p.onClearScope} /> : null}
      <ShDropdownChip
        options={p.levelOptions}
        value={p.level}
        onChange={p.onLevelChange}
        menuTitle={p.levelMenuTitle}
      />
      <ShDropdownChip
        options={p.sourceOptions}
        value={p.source}
        onChange={p.onSourceChange}
        menuTitle={p.sourceMenuTitle}
      />
      <span className="sh-log-view__count" aria-live="polite">
        {p.countText(p.shown, p.totalCount ?? p.entries.length)}
      </span>
    </ShFocusable>
  );
}

/**
 * The log view: scope chip, level and source pickers, counter, then the lines filtered here.
 * New lines arrive through `entries`; nothing polls.
 *
 * @example
 * ```tsx
 * <ShLogView
 *   entries={entries}
 *   levelOptions={[{ value: "all", label: "All levels" }, { value: "errors", label: "Errors", match: ["error"] }]}
 *   level={level}
 *   onLevelChange={setLevel}
 *   sourceOptions={[{ value: "all", label: "All sources" }]}
 *   source={source}
 *   onSourceChange={setSource}
 *   levelMenuTitle="Level"
 *   sourceMenuTitle="Source"
 *   countText={(shown, total) => `${shown} of ${total}`}
 * />
 * ```
 */
export function ShLogView(p: ShLogViewProps) {
  const [expandedId, toggle] = useExpanded(p);
  const [limit, more] = useLineWindow(p.lineWindow);
  const visible = filterLogEntries(p.entries, {
    levels: matchOf(p.levelOptions, p.level),
    sources: matchOf(p.sourceOptions, p.source),
    scope: p.scope?.id,
  });
  const drawn = visible.length > limit ? visible.slice(0, limit) : visible;
  return (
    <div className="sh-log-view">
      <LogToolbar {...p} shown={visible.length} />
      <div className="sh-log-view__list" role="log" aria-label={p.ariaLabel}>
        {visible.length === 0 && p.emptyText ? (
          <p className="sh-section__note">{p.emptyText}</p>
        ) : null}
        {drawn.map((e) => (
          <ShLogLine
            key={e.id}
            level={e.level}
            levelLabel={p.levelLabels?.[e.level]}
            source={e.source}
            message={e.message}
            time={e.time}
            detail={e.detail}
            expanded={expandedId === e.id}
            onToggle={() => toggle(e.id)}
            actions={p.entryActions?.(e)}
          />
        ))}
      </div>
      {p.lineWindow && drawn.length < visible.length ? (
        <div className="sh-log-view__more">
          <ShButton shape="wide" onActivate={more}>
            {p.lineWindow.moreLabel(visible.length - drawn.length)}
          </ShButton>
        </div>
      ) : null}
    </div>
  );
}
