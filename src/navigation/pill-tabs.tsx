import { type ReactNode, type RefObject, useEffect, useRef } from "react";
import { ShCount } from "../controls";
import { focusElement, ShFocusable, useTabStep } from "../focus";
import { ShButtonMark } from "../media";
import { useSh } from "../provider";

/** One tab of a {@link ShPillTabs} strip. */
export interface ShPillTab<T extends string = string> {
  /** Reported to `onChange` when the tab is chosen. */
  id: T;
  /** The tab's name. */
  label: string;
  /** Drawn before the label. */
  icon?: ReactNode;
  /** A count in gray inside the tab. */
  count?: number;
}

/** Props of {@link ShPillTabs}. */
export interface ShPillTabsProps<T extends string = string> {
  /** The tabs in order. */
  tabs: ReadonlyArray<ShPillTab<T>>;
  /** The id of the chosen tab. */
  active: T;
  /** Called with the id of the tab the user chose. */
  onChange: (id: T) => void;
  /** The L1 and R1 marks at the strip's ends. */
  bumperMarks?: boolean;
  /** Accessible name of the tab list. */
  ariaLabel?: string;
}

// Scrolls the strip, which keeps one line, just enough to show the tab at `index`. The strip may be in
// another window than the library's code, so the tab is not checked against this window's types.
function reveal(list: HTMLElement | null, index: number) {
  const tab = list?.children[index] as HTMLElement | undefined;
  if (!list || !tab) return;
  const end = tab.offsetLeft + tab.offsetWidth;
  list.scrollLeft = Math.min(tab.offsetLeft, Math.max(list.scrollLeft, end - list.clientWidth));
}

// Keeps the tab at `index` in view: when the selection or the tabs change, and whenever the strip is
// laid out again, as when it shows after being hidden or the window changes size.
function useReveal(list: RefObject<HTMLDivElement | null>, index: number, count: number) {
  useEffect(() => {
    const el = list.current;
    if (!el) return undefined;
    reveal(el, index);
    const Sizes = el.ownerDocument.defaultView?.ResizeObserver;
    if (!Sizes) return undefined;
    const sizes = new Sizes(() => reveal(el, index));
    sizes.observe(el);
    return () => sizes.disconnect();
  }, [list, index, count]);
}

// Whether the selected tab takes the focus after a switch: the focus was on another tab of the
// strip, or on content of a page that left with the old tab.
function takesFocus(list: HTMLElement): boolean {
  const active = list.ownerDocument.activeElement;
  if (list.contains(active)) return true;
  const page = list.closest(".sh-page");
  return page !== null && !page.contains(active);
}

// The focus goes with the selection, so A on the focused tab never switches back to the old one.
function useFocusFollows(list: RefObject<HTMLDivElement | null>, index: number, active: string) {
  const { ui } = useSh();
  const shown = useRef(active);
  useEffect(() => {
    if (shown.current === active) return;
    shown.current = active;
    const el = list.current;
    if (el && takesFocus(el)) focusElement(ui, el.children[index]);
  }, [list, index, active]);
}

/**
 * A page's centered tab strip, each tab a pill with its label and an optional icon. Inside a page
 * shell or a side panel, L1 and R1 switch the tab wherever focus is in that area, and the focus moves
 * with the selection when it was on the strip. The tabs keep one line wherever the strip is, scrolled
 * sideways to the selected one when they do not fit; they never wrap to a second line.
 */
export function ShPillTabs<T extends string>(p: ShPillTabsProps<T>) {
  useTabStep(p.tabs, p.active, p.onChange);
  const list = useRef<HTMLDivElement>(null);
  const index = p.tabs.findIndex((tab) => tab.id === p.active);
  useReveal(list, index, p.tabs.length);
  useFocusFollows(list, index, p.active);
  return (
    <ShFocusable className="sh-pill-tabs" role="tablist" aria-label={p.ariaLabel} flow="horizontal">
      {p.bumperMarks ? <ShButtonMark button="BUMPER_LEFT" /> : null}
      <div className="sh-pill-tabs__list" ref={list}>
        {p.tabs.map((tab) => (
          <ShFocusable
            key={tab.id}
            as="button"
            role="tab"
            className="sh-pill-tab"
            aria-selected={tab.id === p.active}
            onActivate={() => p.onChange(tab.id)}
          >
            {tab.icon}
            <span className="sh-pill-tab__label">{tab.label}</span>
            {tab.count ? <ShCount value={tab.count} /> : null}
          </ShFocusable>
        ))}
      </div>
      {p.bumperMarks ? <ShButtonMark button="BUMPER_RIGHT" /> : null}
    </ShFocusable>
  );
}
