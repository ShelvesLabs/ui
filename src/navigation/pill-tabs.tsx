import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { useTabStep } from "./tab-step";

export interface ShPillTab<T extends string = string> {
  id: T;
  label: string;
  /** Drawn before the label. */
  icon?: ReactNode;
}

export interface ShPillTabsProps<T extends string = string> {
  tabs: ReadonlyArray<ShPillTab<T>>;
  active: T;
  onChange: (id: T) => void;
  /** @deprecated Every tab shows its label; the option changes nothing. */
  labels?: "active" | "all";
  ariaLabel?: string;
}

/**
 * A page's centered tab strip, each tab a pill with its label and an optional icon. Inside a page
 * shell or a side panel, L1 and R1 switch the tab wherever focus is in that area.
 */
export function ShPillTabs<T extends string>(p: ShPillTabsProps<T>) {
  useTabStep(p.tabs, p.active, p.onChange);
  return (
    <ShFocusable className="sh-pill-tabs" role="tablist" aria-label={p.ariaLabel} flow="horizontal">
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
        </ShFocusable>
      ))}
    </ShFocusable>
  );
}
