import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";
import { ShSearchField } from "../controls";
import { ShFocusable } from "../focus";
import type { ShPressButton } from "../focus";
import type { ShSuggestion } from "../inputs";
import { cx } from "../kernel";
import { useOwnFocus } from "./own-focus";

/** Props of {@link ShOverlaySearch}. */
export interface ShOverlaySearchProps {
  /** The text in the field. */
  value: string;
  /** Gets the text as it changes. */
  onChange: (value: string) => void;
  /** Accessible name of the input. */
  label: string;
  /** Shown while the field is empty. */
  placeholder?: string;
  /** Searches for the text on Enter, and `searchAfter` after the last change, once the text is
   *  long enough. */
  onSearch?: (query: string) => void;
  /** Milliseconds after the last change the search starts by itself; Enter alone when absent. */
  searchAfter?: number;
  /** The fewest characters a search starts with; 1 by default. @default 1 */
  minLength?: number;
  /** What the search gives, best first, listed under the field. */
  results?: ReadonlyArray<ShSuggestion>;
  /** Called with the id of the result A picked. */
  onPick?: (id: string) => void;
  /** The results list's name ("Results"). */
  resultsLabel?: string;
  /** B or one of the `closeOn` buttons. */
  onClose: () => void;
  /** More buttons that close the search, besides B, as the shoulder buttons. */
  closeOn?: ReadonlyArray<ShPressButton>;
  /** Called once with the input as the search opens, for the plugin's own keyboard; answers what
   *  undoes it when the search closes. */
  onOpen?: (input: HTMLInputElement) => (() => void) | undefined;
  /** Added to the layer over the screen. */
  className?: string;
}

const FIELD = "field";
const ofResult = (id: string) => `result:${id}`;
const longEnough = (p: ShOverlaySearchProps, text: string) =>
  text.trim().length >= (p.minLength ?? 1);

// The search starts `searchAfter` after the last change; Enter starts it at once, in place of the
// delay.
function useSearch(p: ShOverlaySearchProps, root: RefObject<HTMLElement | null>) {
  const latest = useRef(p);
  useLayoutEffect(() => {
    latest.current = p;
  });
  const pending = useRef<() => void>(undefined);
  useEffect(() => {
    const win = root.current?.ownerDocument.defaultView;
    if (!win || p.searchAfter === undefined || !longEnough(p, p.value)) return undefined;
    const id = win.setTimeout(() => latest.current.onSearch?.(p.value), p.searchAfter);
    pending.current = () => win.clearTimeout(id);
    return pending.current;
  }, [p.value, p.searchAfter]);
  return (text: string) => {
    pending.current?.();
    if (longEnough(latest.current, text)) latest.current.onSearch?.(text);
  };
}

function useOpen(p: ShOverlaySearchProps, root: RefObject<HTMLElement | null>) {
  const onOpen = useRef(p.onOpen);
  useEffect(() => {
    const input = root.current?.querySelector("input");
    return input ? (onOpen.current?.(input) ?? undefined) : undefined;
  }, []);
}

type OwnFocus = ReturnType<typeof useOwnFocus>;

function Result({
  result,
  search,
  own,
}: {
  result: ShSuggestion;
  search: ShOverlaySearchProps;
  own: OwnFocus;
}) {
  return (
    <ShFocusable
      as="button"
      className="sh-choice"
      role="option"
      aria-selected={false}
      elementRef={own.keep(ofResult(result.id))}
      onActivate={() => search.onPick?.(result.id)}
      onPress={own.onPress(ofResult(result.id), () => search.onPick?.(result.id))}
    >
      <span className="sh-choice__text">
        <span className="sh-choice__label">{result.label}</span>
        {result.detail ? <span className="sh-choice__desc">{result.detail}</span> : null}
      </span>
    </ShFocusable>
  );
}

/**
 * A search field over the screen with its results under it, for a layer the client's navigation
 * does not reach: the field takes the focus as it opens, and up and down go between the field and
 * the results, wrapping at the ends; A on a result picks it.
 *
 * @example
 * ```tsx
 * <ShOverlaySearch label="Search" value={text} onChange={setText} searchAfter={2000} minLength={3}
 *   onSearch={search} results={matches} onPick={open} resultsLabel="Results" onClose={close} />
 * ```
 */
export function ShOverlaySearch(p: ShOverlaySearchProps) {
  const root = useRef<HTMLDivElement>(null);
  const results = p.results ?? [];
  const own = useOwnFocus({
    order: [FIELD, ...results.map((r) => ofResult(r.id))],
    closes: (button) => button === "CANCEL" || Boolean(p.closeOn?.includes(button)),
    onClose: p.onClose,
  });
  const search = useSearch(p, root);
  useOpen(p, root);
  const keepField = own.keep(FIELD);
  return (
    <div className={cx("sh-overlay-search", p.className)}>
      <div ref={root} className="sh-overlay-search__box">
        <ShFocusable
          className="sh-overlay-search__field"
          elementRef={(el) => keepField(el?.querySelector("input") ?? null)}
          onPress={own.onPress(FIELD)}
        >
          <ShSearchField
            label={p.label}
            placeholder={p.placeholder}
            value={p.value}
            onChange={p.onChange}
            onSubmit={search}
          />
        </ShFocusable>
        {results.length > 0 ? (
          <ShFocusable
            className="sh-choice-list"
            role="listbox"
            aria-label={p.resultsLabel}
            flow="vertical"
          >
            {results.map((r) => (
              <Result key={r.id} result={r} search={p} own={own} />
            ))}
          </ShFocusable>
        ) : null}
      </div>
    </div>
  );
}
