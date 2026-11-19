import { createElement, useEffect, useRef, useState } from "react";
import type { ComponentType, ReactNode, RefObject } from "react";
import { ShFocusable, focusElement, hasFocusTarget } from "../focus";
import type { ShDirection } from "../focus";
import { ShIcon } from "../icons";
import { useSh } from "../provider";
import type { ShContextValue } from "../provider";

export interface ShMenuAction {
  id: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  /** `danger` marks a destructive action in the library's own menu; the client's menu items take
   *  no tone, so the label always says what it does. */
  tone?: "danger";
}

export interface ShActionMenuOptions {
  actions: ReadonlyArray<ShMenuAction>;
  /** Title of the host menu and accessible name of the library's own menu. */
  menuTitle: string;
}

type AnyComponent = ComponentType<Record<string, unknown>>;

const ITEM = '[role="menuitem"]:not([aria-disabled="true"])';

// Needs all three menu members; false when one is missing.
function openHostMenu(ctx: ShContextValue, p: ShActionMenuOptions): boolean {
  const { openMenu, ActionMenu, ActionMenuItem } = ctx.ui.choice ?? {};
  if (!openMenu || !ActionMenu || !ActionMenuItem) return false;
  const items = p.actions.map((a) =>
    createElement(
      ActionMenuItem as AnyComponent,
      { key: a.id, disabled: a.disabled, onSelected: () => a.onSelect() },
      a.label,
    ),
  );
  openMenu(createElement(ActionMenu as AnyComponent, { label: p.menuTitle }, ...items));
  return true;
}

function enabledItems(list: HTMLElement | null): HTMLElement[] {
  return list ? Array.from(list.querySelectorAll<HTMLElement>(ITEM)) : [];
}

/**
 * Action-menu behavior for any trigger: `open()` shows the host's context menu, else toggles the
 * library's own `list`, which takes focus when it opens and gives it back to `triggerRef`'s
 * element when it closes.
 */
export function useShActionMenu(p: ShActionMenuOptions) {
  const ctx = useSh();
  const [expanded, setExpanded] = useState(false);
  const triggerRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLElement>(null);
  const opened = useRef(false);
  const { ui } = ctx;

  useEffect(() => {
    if (expanded) {
      opened.current = true;
      focusElement(ui, enabledItems(listRef.current)[0]);
    } else if (opened.current) {
      opened.current = false;
      focusElement(ui, triggerRef.current);
    }
  }, [expanded, ui]);

  const close = () => setExpanded(false);
  const open = () => {
    if (expanded) close();
    else if (!openHostMenu(ctx, p)) setExpanded(true);
  };
  const pick = (a: ShMenuAction) => {
    close();
    a.onSelect();
  };
  const list = expanded ? (
    <ShActionList {...p} listRef={listRef} onPick={pick} onClose={close} />
  ) : null;
  return { open, expanded, list, triggerRef: triggerRef as RefObject<HTMLElement | null> };
}

function ShActionList(
  p: ShActionMenuOptions & {
    listRef: RefObject<HTMLElement | null>;
    onPick: (a: ShMenuAction) => void;
    onClose: () => void;
  },
) {
  const { ui } = useSh();
  // Steam's navigation moves between the items; the keyboard fallback needs the arrows.
  const step = (dir: ShDirection): boolean => {
    const items = enabledItems(p.listRef.current);
    const at = items.indexOf(p.listRef.current?.ownerDocument.activeElement as HTMLElement);
    const next = dir === "up" ? at - 1 : dir === "down" ? at + 1 : -1;
    if (at < 0 || next < 0 || next >= items.length) return false;
    items[next].focus();
    return true;
  };
  return (
    <ShFocusable
      className="sh-choice-list sh-choice-list--popover sh-choice-list--end"
      role="menu"
      aria-label={p.menuTitle}
      onCancel={p.onClose}
      elementRef={p.listRef}
    >
      {p.actions.map((a) => (
        <ShFocusable
          key={a.id}
          className="sh-choice"
          role="menuitem"
          data-sh-tone={a.tone === "danger" ? "danger" : undefined}
          disabled={a.disabled}
          onActivate={() => p.onPick(a)}
          onCancel={p.onClose}
          onDirection={hasFocusTarget(ui) ? undefined : step}
        >
          <span>{a.label}</span>
        </ShFocusable>
      ))}
    </ShFocusable>
  );
}

export interface ShActionMenuProps extends ShActionMenuOptions {
  /** Accessible name and hint of the trigger, which shows only an icon. */
  label: string;
  /** The trigger's icon; the "more" icon by default. */
  icon?: ReactNode;
  disabled?: boolean;
}

/** A circle button that opens a list of actions through the host's menu, or a list of its own. */
export function ShActionMenu(p: ShActionMenuProps) {
  const menu = useShActionMenu(p);
  return (
    <span className="sh-dropdown">
      <ShFocusable
        as="button"
        className="sh-circle-btn"
        aria-label={p.label}
        title={p.label}
        aria-haspopup="menu"
        aria-expanded={menu.expanded}
        disabled={p.disabled}
        onActivate={menu.open}
        elementRef={menu.triggerRef}
      >
        {p.icon ?? <ShIcon name="more" />}
      </ShFocusable>
      {menu.list}
    </span>
  );
}
