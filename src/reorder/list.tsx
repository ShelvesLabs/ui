import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { ShMenuAction } from "../choice";
import { ShFocusable, hasFocusTarget } from "../focus";
import type { ShFocusableProps } from "../focus";
import { useSh } from "../provider";
import { createGrabControl } from "./grab";
import type { Grab, GrabControl, GrabMode } from "./grab";
import { LABEL, ROW, TARGET, positionsOf, rowKeys, sameIds } from "./order";
import { useShPointerReorder } from "./pointer";
import { RowMenu } from "./row-menu";

/** The footer texts of a grab, in the user's language. */
export interface ShReorderTexts {
  /** Footer text of the button that picks a row up. */
  grab: string;
  /** Footer text of the button that puts the row down. */
  drop: string;
  /** Footer text of the button that puts the row back. */
  cancel: string;
  /** Footer text of moving the row up. */
  up: string;
  /** Footer text of moving the row down. */
  down: string;
}

/** The parts of a row besides its label and actions, as the library's row has them. */
export interface ShReorderRowParts {
  /** Drawn before the label. */
  icon?: ReactNode;
  /** Short line under the label. */
  description?: ReactNode;
  /** On the right of the target, before the actions (a value, a dot, a switch). */
  control?: ReactNode;
  /** Drawn as the list's selected item. */
  selected?: boolean;
}

/** Props of {@link ShReorderList}. */
export interface ShReorderListProps<T> {
  /** In display order; the list never changes them. */
  items: ReadonlyArray<T>;
  /** Unique within the items and stable across renders. */
  getId: (item: T) => string;
  /** The row's label. */
  renderLabel: (item: T) => ReactNode;
  /** The item's own controls, on the right of its row. */
  renderActions?: (item: T) => ReactNode;
  /** The icon, description, control and selected state of an item's row. */
  rowParts?: (item: T) => ShReorderRowParts;
  /** Receives the full new order, once per drop that changed it. */
  onReorder: (ids: string[]) => void;
  /** The footer texts of a grab. */
  texts: ShReorderTexts;
  /** The button that grabs a row from its target: A (default), Y or X. */
  grabButton?: GrabMode;
  /** What A on a target does in the Y and X modes; without it, A opens the row menu. */
  rowAction?: (item: T) => void;
  /** The footer text of the row action. */
  rowActionText?: string;
  /** What the menu button (≡) on a target does while idle; `grab` picks that row up. Entries it
   *  returns open as the row's menu. */
  rowMenu?: (item: T, grab: () => void) => ReadonlyArray<ShMenuAction> | void;
  /** The footer text of the row menu. */
  rowMenuText?: string;
  /** The title of the row's menu, or of each row's; defaults to its footer text. */
  rowMenuTitle?: string | ((item: T) => string);
  /** Adds the touch and mouse hold-drag. */
  pointer?: boolean;
  /** Names this list as a place rows of another list may be dropped on. */
  dropPlace?: string;
  /** A row of this list dropped by the pointer on another list's place: its id and that place.
   *  From the controller, the row's menu offers the same move. */
  onMoveTo?: (id: string, place: string) => void;
  /** Accessible name of the list. */
  label?: string;
}

interface OpenMenu {
  id: string;
  actions: ReadonlyArray<ShMenuAction>;
  // Each press opens a menu of its own, so the client's menu opens again on the same row.
  press: number;
}

// Lays the rows out as a column even without the stylesheet, so the would-be order shows.
const COLUMN = { display: "flex", flexDirection: "column" } as const;

type Footer = Pick<
  ShFocusableProps,
  | "okLabel"
  | "cancelLabel"
  | "upLabel"
  | "downLabel"
  | "secondaryLabel"
  | "optionsLabel"
  | "menuLabel"
>;

interface RowProps<T> {
  item: T;
  id: string;
  rowKey: string;
  index: number;
  position: number | undefined;
  grabbed: boolean;
  lifted: boolean;
  host: boolean;
  mode: GrabMode;
  footer: Footer;
  description: string | undefined;
  control: GrabControl;
  renderLabel: (item: T) => ReactNode;
  renderActions?: (item: T) => ReactNode;
  rowParts?: (item: T) => ShReorderRowParts;
  menu?: ReactNode;
}

function RowView<T>(p: RowProps<T>) {
  const { control, index } = p;
  const [register] = useState(() => (el: Element | null) => control.register(p.rowKey, el));
  const actions = p.renderActions?.(p.item);
  const parts = p.rowParts?.(p.item);
  return (
    <li
      ref={register}
      className="sh-reorder__item"
      {...{ [ROW]: p.id }}
      data-sh-grabbed={p.grabbed ? "true" : undefined}
      data-sh-lifted={p.lifted ? "true" : undefined}
      style={p.position === undefined ? undefined : { order: p.position }}
    >
      <ShFocusable
        className="sh-row"
        flow="horizontal"
        focusWithin
        data-sh-selected={parts?.selected ? "true" : undefined}
      >
        <ShFocusable
          className="sh-row__main"
          {...{ [TARGET]: "" }}
          focusable
          onActivate={p.mode === "a" ? undefined : (evt) => control.onActivate(index, evt)}
          onOk={(press) => control.ok(index, press)}
          onPress={(press) => control.onPress(index, press)}
          onDirection={() => control.onDirection(index)}
          onCancel={p.grabbed ? (evt) => control.onCancel(index, evt) : undefined}
          aria-description={p.description}
          {...p.footer}
        >
          {parts?.icon ? <span className="sh-row__icon">{parts.icon}</span> : null}
          <span className="sh-row__text">
            <span className="sh-row__label" {...{ [LABEL]: "" }}>
              {p.renderLabel(p.item)}
            </span>
            {parts?.description ? <span className="sh-row__desc">{parts.description}</span> : null}
          </span>
          {parts?.control ? <span className="sh-row__control">{parts.control}</span> : null}
        </ShFocusable>
        {actions || p.menu ? (
          <span className="sh-row__after">
            {actions}
            {p.menu}
          </span>
        ) : null}
      </ShFocusable>
    </li>
  );
}

// A row renders again only when its own inputs change: a move costs the two rows it swaps.
const Row = memo(RowView) as typeof RowView;

function footerOf(
  t: Partial<ShReorderTexts> | undefined,
  mode: GrabMode,
  grabbed: boolean,
  actionText?: string,
  menuText?: string,
): Footer {
  if (grabbed) {
    const drop = t?.drop;
    return {
      okLabel: drop,
      cancelLabel: t?.cancel,
      upLabel: t?.up,
      downLabel: t?.down,
      optionsLabel: mode === "y" ? drop : undefined,
    };
  }
  const idle: Footer = { okLabel: mode === "a" ? t?.grab : actionText, menuLabel: menuText };
  if (mode === "y") idle.optionsLabel = t?.grab;
  if (mode === "x") idle.secondaryLabel = t?.grab;
  return idle;
}

function menuTitleOf<T>(p: ShReorderListProps<T>, item: T): string {
  const title = typeof p.rowMenuTitle === "function" ? p.rowMenuTitle(item) : p.rowMenuTitle;
  return title ?? p.rowMenuText ?? "";
}

// Without the host's footer, the texts of the buttons that act on a target describe it; only the
// A mode grabs from the keyboard.
function describe(f: Footer, host: boolean, mode: GrabMode): string | undefined {
  if (host) return undefined;
  const texts = mode === "a" ? [f.okLabel, f.cancelLabel, f.upLabel, f.downLabel] : [f.okLabel];
  const shown = texts.filter(Boolean);
  return shown.length > 0 ? shown.join(" ") : undefined;
}

/**
 * A list the controller reorders one row at a time: the grab button on a row's target picks it
 * up, the D-pad moves it, A drops it (saving once when its place changed) and B puts it back. The
 * grab button is A, or Y or X for rows whose A runs a row action. The footer names each button in
 * the caller's texts; `pointer` adds the touch and mouse hold-drag.
 */
export function ShReorderList<T>(p: ShReorderListProps<T>) {
  const { ui } = useSh();
  const host = hasFocusTarget(ui);
  const mode: GrabMode = p.grabButton === "y" || p.grabButton === "x" ? p.grabButton : "a";
  const [grab, setGrab] = useState<Grab | null>(null);
  const [control] = useState(() => createGrabControl(setGrab));
  const rootRef = useRef<HTMLUListElement>(null);
  const ids = p.items.map((item) => p.getId(item));
  const keys = rowKeys(ids);
  const drag = useShPointerReorder({
    ids,
    onReorder: p.onReorder,
    enabled: Boolean(p.pointer),
    onMoveTo: p.onMoveTo,
  });
  const { items, rowAction, rowMenu } = p;
  const [menu, setMenu] = useState<OpenMenu | null>(null);
  const presses = useRef(0);
  const [closeMenu] = useState(() => () => setMenu(null));
  // A row that leaves the list takes its open menu along: shown again, it opens none by itself.
  if (menu && !ids.includes(menu.id)) setMenu(null);
  const onRowMenu = rowMenu
    ? (index: number, grab: () => void) => {
        const actions = rowMenu(items[index], grab);
        if (!actions?.length) return;
        presses.current += 1;
        setMenu({ id: ids[index], actions, press: presses.current });
      }
    : undefined;

  useLayoutEffect(() => {
    control.sync(
      {
        ids,
        keys,
        onReorder: p.onReorder,
        mode,
        rowAction: rowAction ? (index) => rowAction(items[index]) : undefined,
        rowMenu: onRowMenu,
        host,
        ui,
        onGrab: drag.cancel,
      },
      rootRef.current,
    );
  });
  useEffect(() => control.attach(), [control]);

  const t = p.texts as Partial<ShReorderTexts> | undefined;
  const texts = useMemo(
    () => ({ grab: t?.grab, drop: t?.drop, cancel: t?.cancel, up: t?.up, down: t?.down }),
    [t?.grab, t?.drop, t?.cancel, t?.up, t?.down],
  );
  const menuText = rowMenu ? p.rowMenuText : undefined;
  const idle = useMemo(
    () => footerOf(texts, mode, false, p.rowActionText, menuText),
    [texts, mode, p.rowActionText, menuText],
  );
  const held = useMemo(() => footerOf(texts, mode, true), [texts, mode]);

  // Items with other ids, or in another order, end the grab: the layout effect commits it.
  const live = grab && sameIds(grab.base, ids) ? grab : null;
  const positions = live && positionsOf(live.perm);

  return (
    <ul
      ref={rootRef}
      className="sh-reorder"
      style={COLUMN}
      aria-label={p.label}
      {...{ "data-sh-reorder": "", "data-sh-drop-place": p.dropPlace }}
      onPointerDown={drag.onPointerDown}
    >
      {p.items.map((item, index) => {
        const grabbed = live?.from === index;
        const footer = grabbed ? held : idle;
        return (
          <Row
            key={keys[index]}
            item={item}
            id={ids[index]}
            rowKey={keys[index]}
            index={index}
            position={positions ? positions[index] : drag.positionOf(ids[index])}
            grabbed={grabbed}
            lifted={drag.lifted === ids[index]}
            host={host}
            mode={mode}
            footer={footer}
            description={describe(footer, host, mode)}
            control={control}
            renderLabel={p.renderLabel}
            renderActions={p.renderActions}
            rowParts={p.rowParts}
            menu={
              menu?.id === ids[index] ? (
                <RowMenu
                  key={menu.press}
                  actions={menu.actions}
                  title={menuTitleOf(p, item)}
                  onClose={closeMenu}
                />
              ) : undefined
            }
          />
        );
      })}
    </ul>
  );
}
