import { Fragment, useRef, useState } from "react";
import type { CSSProperties, ReactNode, RefObject } from "react";
import {
  ShFocusable,
  focusElement,
  hasFocusTarget,
  useCloseOnCancel,
  useFocusOnOpen,
} from "../focus";
import type { ShDirection } from "../focus";
import { ShIcon } from "../icons";
import { useSh } from "../provider";
import { anchorOf, openHostMenu } from "./host-menu";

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
  /** A submenu, which the action opens beside it; its own actions may open further submenus. */
  actions?: ReadonlyArray<ShMenuAction>;
  /** The action the focus starts on when its menu or submenu opens; one per menu or submenu,
   *  and the first when none says so. */
  initial?: boolean;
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

const ITEM = '[role="menuitem"]:not([aria-disabled="true"])';
const INITIAL = "[data-sh-initial]";

function enabledItems(list: HTMLElement | null): HTMLElement[] {
  return list ? Array.from(list.querySelectorAll<HTMLElement>(ITEM)) : [];
}

// Steam's navigation moves between the items; the keyboard fallback needs the arrows.
function moveIn(list: HTMLElement | null, dir: ShDirection): boolean {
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
  useFocusOnOpen(expanded, listRef, ITEM, INITIAL);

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

// What the item says about its action: tone, submenu and where the focus starts.
const itemMarks = (a: ShMenuAction) => ({
  "data-sh-tone": a.tone,
  "data-sh-branch": a.actions ? a.id : undefined,
  "data-sh-initial": a.initial || undefined,
  "aria-haspopup": a.actions ? ("menu" as const) : undefined,
});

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
        {...itemMarks(a)}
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

// An open submenu: its action, its top within the menu and the item that opened it.
type Branch = { action: ShMenuAction; top: number; item: HTMLElement | null };

const levelOf = (menu: HTMLElement | null, depth: number) =>
  menu?.querySelector<HTMLElement>(`[data-sh-depth="${depth}"]`) ?? null;

function branchItem(level: HTMLElement | null, a: ShMenuAction) {
  const all = level?.querySelectorAll<HTMLElement>("[data-sh-branch]") ?? [];
  return Array.from(all).find((el) => el.getAttribute("data-sh-branch") === a.id) ?? null;
}

// Right on a branch item opens its submenu; left in a submenu closes it.
function branchMove(depth: number, a: ShMenuAction, dir: ShDirection) {
  if (dir === "right" && a.actions) return "open";
  return dir === "left" && depth > 0 ? "close" : null;
}

type Branches = { path: ReadonlyArray<Branch>; opened: Branch | null };

// The open submenus, outermost first, and the last one opened, which takes focus; closing one
// gives focus back to its item instead.
function useBranches(menuRef: RefObject<HTMLElement | null>) {
  const { ui } = useSh();
  const [state, setState] = useState<Branches>({ path: [], opened: null });
  const { path } = state;
  const open = (depth: number, a: ShMenuAction) => {
    const item = branchItem(levelOf(menuRef.current, depth), a);
    const top = (path[depth - 1]?.top ?? 0) + (item?.offsetTop ?? 0);
    const opened = { action: a, top, item };
    setState({ path: [...path.slice(0, depth), opened], opened });
  };
  // `depth` is the submenu's own, from 1.
  const close = (depth: number) => {
    focusElement(ui, path[depth - 1]?.item);
    setState({ path: path.slice(0, depth - 1), opened: state.opened });
  };
  const go = (depth: number, a: ShMenuAction, dir: ShDirection) => {
    const to = branchMove(depth, a, dir);
    if (to === "open") open(depth, a);
    if (to === "close") close(depth);
    return to !== null;
  };
  // The keyboard's arrows among the items of the list at `depth`.
  const arrow = (depth: number, dir: ShDirection) => moveIn(levelOf(menuRef.current, depth), dir);
  return { ...state, open, close, go, arrow };
}

function ShActionList(
  p: ShActionMenuOptions & {
    listRef: RefObject<HTMLElement | null>;
    onPick: (a: ShMenuAction) => void;
    onClose: () => void;
  },
) {
  const { ui } = useSh();
  const fallback = !hasFocusTarget(ui);
  const menuRef = useRef<HTMLDivElement>(null);
  const deepest = useRef<HTMLElement>(null);
  const branches = useBranches(menuRef);
  const { path } = branches;
  useFocusOnOpen(branches.opened, deepest, ITEM, INITIAL);

  const activate = (depth: number) => (a: ShMenuAction) =>
    a.actions ? branches.open(depth, a) : p.onPick(a);
  const move = (depth: number) => (a: ShMenuAction, dir: ShDirection) =>
    branches.go(depth, a, dir) || (fallback && branches.arrow(depth, dir));

  return (
    <div className="sh-menu" ref={menuRef}>
      <ShFocusable
        className="sh-choice-list"
        role="menu"
        aria-label={p.menuTitle}
        data-sh-depth={0}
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
          onActivate={activate(0)}
          onCancel={p.onClose}
          onDirection={move(0)}
        />
        {p.closeLabel ? (
          <>
            <MenuLine />
            <MenuItems
              actions={[{ id: "", label: p.closeLabel }]}
              onActivate={p.onClose}
              onCancel={p.onClose}
              onDirection={move(0)}
            />
          </>
        ) : null}
      </ShFocusable>
      {path.map((b, at) => (
        <ShFocusable
          key={`${at}:${b.action.id}`}
          className="sh-choice-list sh-choice-list--sub"
          role="menu"
          aria-label={b.action.label}
          data-sh-depth={at + 1}
          style={{ top: `${b.top}px`, "--sh-menu-depth": at + 1 } as CSSProperties}
          onCancel={() => branches.close(at + 1)}
          elementRef={at === path.length - 1 ? deepest : undefined}
        >
          <MenuItems
            actions={b.action.actions ?? []}
            onActivate={activate(at + 1)}
            onCancel={() => branches.close(at + 1)}
            onDirection={move(at + 1)}
          />
        </ShFocusable>
      ))}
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
