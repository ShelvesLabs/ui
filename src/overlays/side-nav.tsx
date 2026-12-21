import { Fragment } from "react";
import type { MouseEvent, ReactNode } from "react";
import { ShHairline } from "../controls";
import { ShFocusable } from "../focus";
import type { ShPressButton } from "../focus";
import { cx } from "../kernel";
import type { ShNavItem } from "../navigation";
import { useOwnFocus } from "./own-focus";

/** Props of {@link ShSideNav}. */
export interface ShSideNavProps {
  /** The items in order; a change of `group` between neighbours starts the group's heading, or a
   *  line when it has none. */
  items: ReadonlyArray<ShNavItem>;
  /** The headings of the groups that have one, by group. */
  headings?: Readonly<Record<string, ReactNode>>;
  /** The item that stands for what is on screen, drawn as the selected one. */
  current?: string;
  /** The item the focus starts on; `current` when absent, then the first item. */
  opensOn?: string;
  /** Called with the id of the activated item. */
  onPick: (id: string) => void;
  /** B, the direction away from the screen's edge, or a pointer outside the column. */
  onClose: () => void;
  /** Accessible name of the column. */
  label: string;
  /** The screen's edge the column sits at; `start` by default. @default "start" */
  side?: "start" | "end";
  /** An item took the focus: the client's gamepad focus through the host, the element's in the
   *  fallback. */
  onItemFocus?: (id: string) => void;
  /** An item lost the focus, the same way. */
  onItemBlur?: (id: string) => void;
  /** Each press and pointer move over the column, as a sign the user is still there. */
  onActivity?: () => void;
  /** Added to the layer over the screen. */
  className?: string;
}

const LEAVING: Record<"start" | "end", ShPressButton> = { start: "DIR_RIGHT", end: "DIR_LEFT" };

function GroupStart(p: {
  item: ShNavItem;
  before?: ShNavItem;
  headings?: ShSideNavProps["headings"];
}) {
  if (!p.before || p.item.group === p.before.group) return null;
  const heading = p.item.group === undefined ? undefined : p.headings?.[p.item.group];
  if (heading == null)
    return (
      <span className="sh-nav-list__line" aria-hidden="true">
        <ShHairline />
      </span>
    );
  return <span className="sh-side-nav__heading">{heading}</span>;
}

type OwnFocus = ReturnType<typeof useOwnFocus>;

function SideItem({ item, nav, own }: { item: ShNavItem; nav: ShSideNavProps; own: OwnFocus }) {
  const pick = () => {
    if (!item.disabled) nav.onPick(item.id);
  };
  return (
    <ShFocusable
      as="button"
      role="menuitem"
      className="sh-nav-item"
      aria-current={item.id === nav.current ? "true" : undefined}
      disabled={item.disabled}
      elementRef={own.keep(item.id)}
      onActivate={() => nav.onPick(item.id)}
      onPress={own.onPress(item.id, pick)}
      onFocusChange={(focused) =>
        focused ? nav.onItemFocus?.(item.id) : nav.onItemBlur?.(item.id)
      }
    >
      <span className="sh-nav-item__content">
        {item.icon ? <span className="sh-nav-item__icon">{item.icon}</span> : null}
        <span className="sh-nav-item__label">{item.label}</span>
      </span>
      {item.meta != null ? <span className="sh-nav-item__meta">{item.meta}</span> : null}
    </ShFocusable>
  );
}

/**
 * A column of items over the screen, at its edge, drawn as the client's settings navigation, for a
 * layer the client's navigation does not reach: the column moves the focus itself, up and down
 * through the items that are not disabled, wrapping at the ends, and it opens with the focus on a
 * chosen item.
 *
 * @example
 * ```tsx
 * <ShSideNav label="Shelves" items={rows} current={here} onPick={go} onClose={close} />
 * ```
 */
export function ShSideNav(p: ShSideNavProps) {
  const side = p.side ?? "start";
  const own = useOwnFocus({
    order: p.items.filter((item) => !item.disabled).map((item) => item.id),
    opensOn: p.opensOn ?? p.current,
    closes: (button) => button === "CANCEL" || button === LEAVING[side],
    onClose: p.onClose,
    onPress: p.onActivity,
  });
  const outside = (e: MouseEvent) => {
    if (e.target === e.currentTarget) p.onClose();
  };
  return (
    <div
      className={cx("sh-side-nav", p.className)}
      data-sh-side={side}
      onClick={outside}
      onPointerMove={p.onActivity}
    >
      <ShFocusable
        className="sh-nav-list sh-side-nav__column"
        role="menu"
        aria-label={p.label}
        flow="vertical"
      >
        {p.items.map((item, at) => (
          <Fragment key={item.id}>
            <GroupStart item={item} before={p.items[at - 1]} headings={p.headings} />
            <SideItem item={item} nav={p} own={own} />
          </Fragment>
        ))}
      </ShFocusable>
    </div>
  );
}
