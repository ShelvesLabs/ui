import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useShActionMenu } from "../choice";
import type { ShMenuAction } from "../choice";
import { ShCircleButton, ShDot } from "../controls";
import { focusElement } from "../focus";
import { ShIcon } from "../icons";
import type { ShState } from "../kernel";
import { useSh } from "../provider";
import { ShReorderList } from "../reorder";
import type { ShReorderTexts } from "../reorder";

export interface ShPluginListItem {
  id: string;
  icon: ReactNode;
  /** Icon tile background (CSS color). */
  iconBg?: string;
  name: ReactNode;
  /** Version or state in words. */
  subtitle?: ReactNode;
  state: ShState;
  /** The health state in words, for assistive tech and the dot's hint. */
  stateLabel: string;
  /** The eye, only for a plugin that declares a tab: whether its own tab is shown, and the
   *  button's accessible name. */
  tab?: { shown: boolean; label: string };
  /** The accessible name of a retry button before the eye, for a plugin that failed. */
  retry?: string;
  /** Drawn selected while the plugin's side panel is open. */
  selected?: boolean;
}

/** The footer texts: the reorder list's, A on a row, and the menu button (≡), which also titles
 *  the menu. */
export interface ShPluginListTexts extends ShReorderTexts {
  open: string;
  menu: string;
}

export interface ShPluginListProps {
  plugins: ReadonlyArray<ShPluginListItem>;
  texts: ShPluginListTexts;
  /** A on a row, a tap or a click. */
  onOpen: (id: string) => void;
  onToggleTab: (id: string) => void;
  onRetry?: (id: string) => void;
  /** The new order of these rows, once per drop that changed it. */
  onReorder: (ids: string[]) => void;
  /** A row's menu entries; `grab` picks the row up as X does. Without it, ≡ does nothing. */
  menu?: (id: string, grab: () => void) => ReadonlyArray<ShMenuAction>;
  /** Accessible name of the list. */
  label?: string;
}

interface OpenMenu {
  id: string;
  actions: ReadonlyArray<ShMenuAction>;
  // Each press opens a menu of its own, so the client's menu opens again on the same row.
  press: number;
}

/**
 * The hub's plugins as rows that A opens and X picks up to move: the reorder list in its X mode,
 * each row with the icon tile, the name, the version or state, the health dot, a retry for a
 * plugin that failed, the eye for a plugin that declares a tab, and the chevron. The menu button
 * opens the caller's entries for the focused row.
 */
export function ShPluginList(p: ShPluginListProps) {
  const [open, setOpen] = useState<OpenMenu | null>(null);
  const presses = useRef(0);
  const { menu, onOpen, onToggleTab, onRetry } = p;
  // A row that leaves the list takes its open menu along: shown again, it opens none by itself.
  if (open && !p.plugins.some((plugin) => plugin.id === open.id)) setOpen(null);
  return (
    <ShReorderList<ShPluginListItem>
      items={p.plugins}
      getId={(plugin) => plugin.id}
      renderLabel={(plugin) => plugin.name}
      rowParts={(plugin) => ({
        icon: (
          <span
            className="sh-plugin-icon"
            style={plugin.iconBg ? ({ "--sh-icon-bg": plugin.iconBg } as CSSProperties) : undefined}
          >
            {plugin.icon}
          </span>
        ),
        description: plugin.subtitle,
        control: <ShDot state={plugin.state} label={plugin.stateLabel} />,
        selected: plugin.selected,
      })}
      renderActions={(plugin) => (
        <>
          {plugin.retry ? (
            <ShCircleButton
              icon={<ShIcon name="refresh" />}
              label={plugin.retry}
              onActivate={() => onRetry?.(plugin.id)}
            />
          ) : null}
          {plugin.tab ? (
            <ShCircleButton
              icon={<ShIcon name={plugin.tab.shown ? "eye" : "eye-off"} />}
              label={plugin.tab.label}
              pressed={plugin.tab.shown}
              onActivate={() => onToggleTab(plugin.id)}
            />
          ) : null}
          <ShIcon name="chevron" className="sh-chevron" />
          {open?.id === plugin.id ? (
            <RowMenu
              key={open.press}
              actions={open.actions}
              title={p.texts.menu}
              onClose={() => setOpen(null)}
            />
          ) : null}
        </>
      )}
      onReorder={p.onReorder}
      texts={p.texts}
      grabButton="x"
      rowAction={(plugin) => onOpen(plugin.id)}
      rowActionText={p.texts.open}
      rowMenu={
        menu
          ? (plugin, grab) => {
              presses.current += 1;
              setOpen({ id: plugin.id, actions: menu(plugin.id, grab), press: presses.current });
            }
          : undefined
      }
      rowMenuText={p.texts.menu}
      label={p.label}
    />
  );
}

// Placed against the row's right edge, out of the actions' flow, so opening moves nothing.
const MENU_ANCHOR = { position: "absolute", right: 0, top: "50%" } as const;

const targetIn = (row: Element | null | undefined) =>
  row?.querySelector<HTMLElement>("[data-sh-reorder-target]") ?? null;

// The client's menu through the host, else the library's own list under the row. Closing gives
// focus back to the row's target, or to a neighbor's when an entry took the row away.
function RowMenu(p: { actions: ReadonlyArray<ShMenuAction>; title: string; onClose: () => void }) {
  const { ui } = useSh();
  const menu = useShActionMenu({ actions: p.actions, menuTitle: p.title });
  const anchor = useRef<HTMLSpanElement>(null);
  const shown = useRef(false);
  const { open, triggerRef, expanded } = menu;
  const { onClose } = p;
  useEffect(() => {
    const row = anchor.current?.closest("[data-sh-reorder-row]");
    const target = targetIn(row);
    const neighbor = targetIn(row?.nextElementSibling) ?? targetIn(row?.previousElementSibling);
    triggerRef.current = target;
    open();
    return () => {
      if (target && !target.isConnected && neighbor?.isConnected) focusElement(ui, neighbor);
    };
    // Opens once; a new press mounts a new menu.
  }, []);
  useEffect(() => {
    if (expanded) shown.current = true;
    else if (shown.current) onClose();
  }, [expanded, onClose]);
  return (
    <span className="sh-dropdown" style={MENU_ANCHOR} ref={anchor}>
      {menu.list}
    </span>
  );
}
