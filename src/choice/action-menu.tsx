import { Fragment, createElement, useRef, useState } from "react";
import type { ComponentType, ReactElement, ReactNode, RefObject } from "react";
import {
  ShFocusable,
  focusElement,
  hasFocusTarget,
  useCloseOnCancel,
  useFocusOnOpen,
} from "../focus";
import type { ShDirection } from "../focus";
import type { HostUiPort } from "../host-port";
import { ShIcon } from "../icons";
import { anchorOf } from "./dropdown";
import { useSh } from "../provider";
import type { ShContextValue } from "../provider";

/** One action of a menu; `actions` makes it open a submenu. */
export interface ShMenuAction {
  /** Identifies the action; unique among its siblings. */
  id: string;
  /** The action's text; it alone says what the action does. */
  label: string;
  /** Runs once when the action is picked. */
  onSelect?: () => void;
  /** Shown but not selectable. */
  disabled?: boolean;
  /** `danger` marks a destructive action, `ok` and `accent` show under the pointer, all in
   *  the library's own menu; the client's menu items take no tone, so the label always says what
   *  the action does. */
  tone?: "danger" | "ok" | "accent";
  /** Actions of another group than the one before them start after a line. */
  group?: string;
  /** A submenu, one level deep, which the action opens beside it. */
  actions?: ReadonlyArray<ShMenuAction>;
}

/** What {@link useShActionMenu} and {@link ShActionMenu} open. */
export interface ShActionMenuOptions {
  /** The menu's actions, in order. */
  actions: ReadonlyArray<ShMenuAction>;
  /** Title of the host menu and accessible name of the library's own menu. */
  menuTitle: string;
  /** Shows the title at the top of the library's own menu too. */
  showTitle?: boolean;
  /** A closing item at the end, after a line: it closes the menu and runs nothing. */
  closeLabel?: string;
}

type AnyComponent = ComponentType<Record<string, unknown>>;

const ITEM = '[role="menuitem"]:not([aria-disabled="true"])';

type HostChoice = NonNullable<HostUiPort["choice"]>;

const make = (member: unknown, props: Record<string, unknown>, ...children: ReactNode[]) =>
  createElement(member as AnyComponent, props, ...children);

const hostLine = (c: HostChoice, key: string) =>
  c.ActionMenuLine ? [make(c.ActionMenuLine, { key })] : [];

// A submenu's own actions are items, one level deep as in the library's menu.
function hostItem(c: HostChoice, a: ShMenuAction, inSubmenu?: boolean): ReactElement {
  const props = { key: a.id, disabled: a.disabled };
  if (!a.actions || inSubmenu) {
    return make(c.ActionMenuItem, { ...props, onSelected: () => a.onSelect?.() }, a.label);
  }
  return make(c.ActionMenuBranch, { ...props, label: a.label }, ...hostItems(c, a.actions, true));
}

function hostItems(c: HostChoice, actions: ReadonlyArray<ShMenuAction>, inSubmenu?: boolean) {
  return actions.flatMap((a, at) => {
    const after = at > 0 && a.group !== actions[at - 1].group;
    return [...(after ? hostLine(c, `line:${a.id}`) : []), hostItem(c, a, inSubmenu)];
  });
}

const closing = (c: HostChoice, label?: string) =>
  label ? [...hostLine(c, "line:close"), hostItem(c, { id: "close", label })] : [];

// Needs all three menu members, and the client's branch for a menu with a submenu; false when one
// is missing.
function openHostMenu(ctx: ShContextValue, p: ShActionMenuOptions, target: unknown): boolean {
  const c = ctx.ui.choice;
  if (!c?.openMenu || !c.ActionMenu || !c.ActionMenuItem) return false;
  if (!c.ActionMenuBranch && p.actions.some((a) => a.actions)) return false;
  const items = [...hostItems(c, p.actions), ...closing(c, p.closeLabel)];
  c.openMenu(make(c.ActionMenu, { label: p.menuTitle }, ...items), target);
  return true;
}

function enabledItems(list: HTMLElement | null): HTMLElement[] {
  return list ? Array.from(list.querySelectorAll<HTMLElement>(ITEM)) : [];
}

// Steam's navigation moves between the items; the keyboard fallback needs the arrows.
function stepIn(list: HTMLElement | null, dir: ShDirection): boolean {
  const items = enabledItems(list);
  const at = items.indexOf(list?.ownerDocument.activeElement as HTMLElement);
  const next = dir === "up" ? at - 1 : dir === "down" ? at + 1 : -1;
  if (at < 0 || next < 0 || next >= items.length) return false;
  items[next].focus();
  return true;
}

/**
 * Action-menu behavior for any trigger: `open()` shows the host's context menu, else toggles the
 * library's own `list`, which takes focus when it opens and gives it back to `triggerRef`'s
 * element when it closes. `triggerProps` go on the trigger: B on it closes the open menu.
 */
export function useShActionMenu(p: ShActionMenuOptions) {
  const ctx = useSh();
  const [expanded, setExpanded] = useState(false);
  const triggerRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLElement>(null);
  const { ui } = ctx;
  useFocusOnOpen(expanded, listRef, ITEM);

  // Focus goes back while the menu is still there, so it never sits on a removed item.
  const close = () => {
    focusElement(ui, triggerRef.current);
    setExpanded(false);
  };
  const open = (evt?: unknown) => {
    if (expanded) close();
    else if (!openHostMenu(ctx, p, triggerRef.current ?? anchorOf(evt))) setExpanded(true);
  };
  const pick = (a: ShMenuAction) => {
    close();
    a.onSelect?.();
  };
  const list = expanded ? (
    <ShActionList {...p} listRef={listRef} onPick={pick} onClose={close} />
  ) : null;
  const triggerProps = useCloseOnCancel(expanded, close);
  return {
    open,
    expanded,
    list,
    triggerRef: triggerRef as RefObject<HTMLElement | null>,
    triggerProps,
  };
}

function MenuItems(p: {
  actions: ReadonlyArray<ShMenuAction>;
  onActivate: (a: ShMenuAction) => void;
  onCancel: () => void;
  onDirection: (a: ShMenuAction, dir: ShDirection) => boolean;
}) {
  return p.actions.map((a, at) => (
    <Fragment key={a.id}>
      {at > 0 && a.group !== p.actions[at - 1].group ? <MenuLine /> : null}
      <ShFocusable
        className="sh-choice"
        role="menuitem"
        data-sh-tone={a.tone}
        data-sh-branch={a.actions ? a.id : undefined}
        aria-haspopup={a.actions ? "menu" : undefined}
        disabled={a.disabled}
        onActivate={() => p.onActivate(a)}
        onCancel={p.onCancel}
        onDirection={(dir) => p.onDirection(a, dir)}
      >
        <span className="sh-choice__text">
          <span className="sh-choice__label">{a.label}</span>
        </span>
        {a.actions ? <ShIcon name="chevron" className="sh-choice__more" /> : null}
      </ShFocusable>
    </Fragment>
  ));
}

function MenuLine() {
  return <div className="sh-choice-list__line" role="separator" />;
}

type Branch = { action: ShMenuAction; top: number };

function ShActionList(
  p: ShActionMenuOptions & {
    listRef: RefObject<HTMLElement | null>;
    onPick: (a: ShMenuAction) => void;
    onClose: () => void;
  },
) {
  const { ui } = useSh();
  const fallback = !hasFocusTarget(ui);
  const [branch, setBranch] = useState<Branch | null>(null);
  const subRef = useRef<HTMLElement>(null);
  const branchItem = useRef<HTMLElement | null>(null);
  useFocusOnOpen(branch, subRef, ITEM);

  const openBranch = (a: ShMenuAction) => {
    const item = Array.from(
      p.listRef.current?.querySelectorAll<HTMLElement>("[data-sh-branch]") ?? [],
    ).find((el) => el.getAttribute("data-sh-branch") === a.id);
    branchItem.current = item ?? null;
    setBranch({ action: a, top: item?.offsetTop ?? 0 });
  };
  const closeBranch = () => {
    focusElement(ui, branchItem.current);
    setBranch(null);
  };
  const activate = (a: ShMenuAction) => (a.actions ? openBranch(a) : p.onPick(a));
  const move = (a: ShMenuAction, dir: ShDirection) => {
    if (dir === "right" && a.actions) {
      openBranch(a);
      return true;
    }
    return fallback && stepIn(p.listRef.current, dir);
  };
  const moveInBranch = (_: ShMenuAction, dir: ShDirection) => {
    if (dir === "left") {
      closeBranch();
      return true;
    }
    return fallback && stepIn(subRef.current, dir);
  };

  return (
    <div className="sh-menu">
      <ShFocusable
        className="sh-choice-list"
        role="menu"
        aria-label={p.menuTitle}
        onCancel={p.onClose}
        elementRef={p.listRef}
      >
        {p.showTitle ? (
          <div className="sh-choice-list__title" aria-hidden="true">
            {p.menuTitle}
          </div>
        ) : null}
        <MenuItems
          actions={p.actions}
          onActivate={activate}
          onCancel={p.onClose}
          onDirection={move}
        />
        {p.closeLabel ? (
          <>
            <MenuLine />
            <MenuItems
              actions={[{ id: "", label: p.closeLabel }]}
              onActivate={p.onClose}
              onCancel={p.onClose}
              onDirection={move}
            />
          </>
        ) : null}
      </ShFocusable>
      {branch ? (
        <ShFocusable
          className="sh-choice-list sh-choice-list--sub"
          role="menu"
          aria-label={branch.action.label}
          style={{ top: `${branch.top}px` }}
          onCancel={closeBranch}
          elementRef={subRef}
        >
          <MenuItems
            actions={branch.action.actions ?? []}
            onActivate={p.onPick}
            onCancel={closeBranch}
            onDirection={moveInBranch}
          />
        </ShFocusable>
      ) : null}
    </div>
  );
}

/** Props of {@link ShActionMenu}. */
export interface ShActionMenuProps extends ShActionMenuOptions {
  /** Accessible name and hint of the trigger, which shows only an icon. */
  label: string;
  /** The trigger's icon; the "more" icon by default. */
  icon?: ReactNode;
  /** The trigger runs nothing. */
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
        {...menu.triggerProps}
      >
        {p.icon ?? <ShIcon name="more" />}
      </ShFocusable>
      {menu.list}
    </span>
  );
}
