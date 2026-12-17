import { useEffect, useRef } from "react";
import type { MouseEvent, ReactNode } from "react";
import { ShFocusable, useTabStep } from "../focus";
import { ShActionGroup, ShButton, ShCount } from "../controls";
import type { ShBackProps, ShHeaderAction } from "../controls";
import { ShIcon } from "../icons";
import { ShButtonMark } from "../media";

/** One tab of {@link ShSidecarTabs}. */
export interface ShSidecarTab {
  /** Reported to `onChange` when the tab is chosen. */
  id: string;
  /** The tab's name; with icon tabs, heard by assistive technology only. */
  label: ReactNode;
  /** A count drawn inside the tab; absent, none is shown. */
  count?: number;
  /** Draws the count in the warm tone of messages not read yet. */
  unread?: boolean;
  /** Drawn before the label, or alone in icon tabs. */
  icon?: ReactNode;
  /** X on the tab, or a click on its close mark, closes what it shows. */
  onClose?: () => void;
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
  /** Footer text of X on a tab that closes, and the name of its close mark. */
  closeLabel?: string;
  /**
   * `icons` draws each tab as its icon alone, its label kept for assistive technology, spread over
   * the bar between the L1 and R1 marks. @default "text"
   */
  variant?: "text" | "icons";
};

function TabClose(p: { onClose: () => void; label?: string }) {
  const close = (e: MouseEvent) => {
    e.stopPropagation();
    p.onClose();
  };
  return (
    <span className="sh-tab__close" title={p.label} aria-hidden="true" onClick={close}>
      <ShIcon name="close" />
    </span>
  );
}

const BumperMark = (p: { button: "BUMPER_LEFT" | "BUMPER_RIGHT" }) => (
  <span className="sh-sidecar-tabs__mark">
    <ShButtonMark button={p.button} />
  </span>
);

const TabIcon = (p: { icon?: ReactNode }) =>
  p.icon ? <span className="sh-tab__icon">{p.icon}</span> : null;

function TextTab(p: { tab: ShSidecarTab; closeLabel?: string }) {
  const { tab } = p;
  return (
    <>
      <TabIcon icon={tab.icon} />
      {tab.label}
      {tab.count ? <ShCount value={tab.count} /> : null}
      {tab.onClose ? <TabClose onClose={tab.onClose} label={p.closeLabel} /> : null}
    </>
  );
}

function Tab(p: { tab: ShSidecarTab; active: boolean; icons: boolean; tabs: ShSidecarTabsProps }) {
  const { tab, tabs } = p;
  return (
    <ShFocusable
      as="button"
      role="tab"
      className={p.icons ? "sh-tab sh-icon-tab" : "sh-tab"}
      aria-selected={p.active}
      data-sh-unread={tab.unread ? true : undefined}
      onActivate={() => tabs.onChange(tab.id)}
      onSecondary={tab.onClose}
      secondaryLabel={tab.onClose && tabs.closeLabel}
    >
      {p.icons ? (
        <>
          <TabIcon icon={tab.icon} />
          <span className="sh-sr-only">{tab.label}</span>
        </>
      ) : (
        <TextTab tab={tab} closeLabel={tabs.closeLabel} />
      )}
    </ShFocusable>
  );
}

/** The sidecar's tab bar: back, the tabs, then the actions. Inside a side panel, L1 and R1 switch
 *  the tab wherever focus is in the panel. */
export function ShSidecarTabs(p: ShSidecarTabsProps) {
  useTabStep(p.tabs, p.active, p.onChange);
  const list = useRef<HTMLElement>(null);
  const icons = p.variant === "icons";
  // L1 and R1 change the tab while focus stays in the content, so nothing else brings it into view.
  useEffect(() => {
    list.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [p.active]);
  return (
    <ShFocusable className="sh-sidecar-tabs" data-sh-variant={p.variant} flow="horizontal">
      {p.onBack && !icons ? (
        <ShButton
          icon={<ShIcon name="back" />}
          ariaLabel={p.backLabel}
          shape="square"
          onActivate={p.onBack}
        />
      ) : null}
      {icons ? <BumperMark button="BUMPER_LEFT" /> : null}
      <ShFocusable
        className="sh-sidecar-tabs__list"
        elementRef={list}
        role="tablist"
        aria-label={p.ariaLabel}
        flow="horizontal"
      >
        {p.tabs.map((tab) => (
          <Tab key={tab.id} tab={tab} active={tab.id === p.active} icons={icons} tabs={p} />
        ))}
      </ShFocusable>
      {icons ? <BumperMark button="BUMPER_RIGHT" /> : null}
      <ShActionGroup actions={p.actions} variant="square" />
    </ShFocusable>
  );
}
