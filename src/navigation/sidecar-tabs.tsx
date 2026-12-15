import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { ShFocusable, useTabStep } from "../focus";
import { ShActionGroup, ShButton, ShCount } from "../controls";
import type { ShBackProps, ShHeaderAction } from "../controls";
import { ShIcon } from "../icons";

/** One tab of {@link ShSidecarTabs}. */
export interface ShSidecarTab {
  /** Reported to `onChange` when the tab is chosen. */
  id: string;
  /** The tab's name. */
  label: ReactNode;
  /** A count drawn inside the tab; absent, none is shown. */
  count?: number;
}

/** The back button on the left closes the sidecar. */
export type ShSidecarTabsProps = ShBackProps & {
  /** Each tab, from left to right. */
  tabs: ReadonlyArray<ShSidecarTab>;
  /** The `id` of the tab on show. */
  active: string;
  /** A tab chosen, by A or by L1 and R1, with its `id`. */
  onChange: (id: string) => void;
  /** Icon actions on the right (copy, refresh, clear, search). */
  actions?: ReadonlyArray<ShHeaderAction>;
  /** The tab list's accessible name. */
  ariaLabel?: string;
};

/** The sidecar's tab bar: back, the tabs, then the actions. Inside a side panel, L1 and R1 switch
 *  the tab wherever focus is in the panel. */
export function ShSidecarTabs(p: ShSidecarTabsProps) {
  useTabStep(p.tabs, p.active, p.onChange);
  const list = useRef<HTMLElement>(null);
  // L1 and R1 change the tab while focus stays in the content, so nothing else brings it into view.
  useEffect(() => {
    list.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [p.active]);
  return (
    <ShFocusable className="sh-sidecar-tabs" flow="horizontal">
      {p.onBack ? (
        <ShButton
          icon={<ShIcon name="back" />}
          ariaLabel={p.backLabel}
          shape="square"
          onActivate={p.onBack}
        />
      ) : null}
      <ShFocusable
        className="sh-sidecar-tabs__list"
        elementRef={list}
        role="tablist"
        aria-label={p.ariaLabel}
        flow="horizontal"
      >
        {p.tabs.map((tab) => (
          <ShFocusable
            key={tab.id}
            as="button"
            role="tab"
            className="sh-tab"
            aria-selected={tab.id === p.active}
            onActivate={() => p.onChange(tab.id)}
          >
            {tab.label}
            {tab.count ? <ShCount value={tab.count} /> : null}
          </ShFocusable>
        ))}
      </ShFocusable>
      <ShActionGroup actions={p.actions} variant="square" />
    </ShFocusable>
  );
}
