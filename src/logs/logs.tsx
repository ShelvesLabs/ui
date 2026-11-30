import { useState } from "react";
import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShButton, ShChip } from "../controls";
import { ShDropdownChip } from "../choice";
import type { ShChoiceOption } from "../choice";

/** Log levels; a host logger's `warn` maps to `warning`. */
export type ShLogLevel = "debug" | "info" | "warning" | "error";

export interface ShLogDetailField {
  key: string;
  label: ReactNode;
  value: ReactNode;
}

/** Structured detail shown when a line is expanded (A on the line). */
export interface ShLogDetail {
  /** First line ("get_sync_folder failed after 3 ms"). */
  summary?: ReactNode;
  /** Named parts of the detail, in the caller's words. */
  fields?: ReadonlyArray<ShLogDetailField>;
}

export interface ShLogLineProps {
  level: ShLogLevel;
  /** Visible level text; defaults to the level in capitals (INFO, WARNING...). */
  levelLabel?: string;
  /** Where the line came from, in the caller's words. */
  source: string;
  message: ReactNode;
  time: ReactNode;
  detail?: ShLogDetail;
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

export interface ShLogEntry {
  id: string;
  level: ShLogLevel;
  source: string;
  message: ReactNode;
  time: ReactNode;
  /** What the line belongs to, in the caller's words (a plugin, a module), for the scope filter. */
  scope?: string;
  detail?: ShLogDetail;
}

/** A filter choice; `match` lists the levels or sources it keeps (absent = all). */
export interface ShLogFilterOption extends ShChoiceOption {
  match?: ReadonlyArray<string>;
}

export interface ShLogFilter {
  levels?: ReadonlyArray<string>;
  sources?: ReadonlyArray<string>;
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
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  /** Accessible name of the remove action ("Show every line"). */
  removeLabel: string;
}

/** The first `size` matching lines and a button that draws `size` more; the counter still counts
 *  every match. A button, not scrolling, because the D-pad reaches only lines that are drawn. */
export interface ShLogWindow {
  size: number;
  /** The button's text for the matching lines not drawn yet ("Show 4,800 more lines"). */
  moreLabel: (hidden: number) => ReactNode;
}

export interface ShLogViewProps {
  entries: ReadonlyArray<ShLogEntry>;
  levelOptions: ReadonlyArray<ShLogFilterOption>;
  level: string;
  onLevelChange: (value: string) => void;
  sourceOptions: ReadonlyArray<ShLogFilterOption>;
  source: string;
  onSourceChange: (value: string) => void;
  /** Titles of the two pickers. */
  levelMenuTitle: string;
  sourceMenuTitle: string;
  /** The scope filter, shown as a chip while it applies; removable only with `onClearScope`. */
  scope?: ShLogScopeFilter | null;
  onClearScope?: () => void;
  /** Counter text, e.g. (3, 142) => "3 of 142 · live" or "142 lines · live". */
  countText: (shown: number, total: number) => ReactNode;
  /** Lines in the whole log; defaults to `entries.length`. */
  totalCount?: number;
  /** Controlled expanded line; uncontrolled when undefined. */
  expandedId?: string | null;
  onExpandedChange?: (id: string | null) => void;
  /** Buttons under an expanded line. */
  entryActions?: (entry: ShLogEntry) => ReactNode;
  /** Visible level texts; a level without one shows its name in capitals. */
  levelLabels?: Partial<Record<ShLogLevel, string>>;
  emptyText?: ReactNode;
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

/** The log view: scope chip, level and source pickers, counter, then the lines filtered here.
 *  New lines arrive through `entries`; nothing polls. */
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
