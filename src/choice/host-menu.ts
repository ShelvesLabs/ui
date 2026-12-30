import { createElement } from "react";
import type { ComponentType, ReactElement, ReactNode } from "react";
import type { HostUiPort } from "../host-port";
import { askHost } from "../provider";
import type { ShContextValue } from "../provider";
import type { ShActionMenuOptions, ShMenuAction } from "./action-menu";

type AnyComponent = ComponentType<Record<string, unknown>>;
type HostChoice = NonNullable<HostUiPort["choice"]>;

// The element an activation came from: the client's menu opens there, as its own dropdown's
// list does.
export function anchorOf(evt: unknown): unknown {
  const target = (evt as { currentTarget?: unknown } | undefined)?.currentTarget;
  return typeof target === "object" && target !== null ? target : undefined;
}

const make = (member: unknown, props: Record<string, unknown>, ...children: ReactNode[]) =>
  createElement(member as AnyComponent, props, ...children);

const hostLine = (c: HostChoice, key: string) =>
  c.ActionMenuLine ? [make(c.ActionMenuLine, { key })] : [];

const initialProps = (c: HostChoice, a: ShMenuAction) => (a.initial ? c.initialItem : undefined);

// A branch holds its actions as they are, so a submenu may open its own.
function hostItem(c: HostChoice, a: ShMenuAction): ReactElement {
  const props = { ...initialProps(c, a), key: a.id, disabled: a.disabled };
  if (!a.actions) {
    return make(c.ActionMenuItem, { ...props, onSelected: () => a.onSelect?.() }, a.label);
  }
  return make(c.ActionMenuBranch, { ...props, label: a.label }, ...hostItems(c, a.actions));
}

function hostItems(c: HostChoice, actions: ReadonlyArray<ShMenuAction>): ReactElement[] {
  return actions.flatMap((a, at) => {
    const after = at > 0 && a.group !== actions[at - 1].group;
    return [...(after ? hostLine(c, `line:${a.id}`) : []), hostItem(c, a)];
  });
}

const closing = (c: HostChoice, label?: string) =>
  label ? [...hostLine(c, "line:close"), hostItem(c, { id: "close", label })] : [];

/**
 * Opens the actions in the host's menu at `target`. It needs all three menu members, and the
 * client's branch for a menu with submenus, which nest as deep as the actions do; false when one
 * is missing or the host does not open it. An `initial` action gets the port's `initialItem`
 * props. The port is asked at every activation.
 */
export function openHostMenu(
  ctx: ShContextValue,
  p: ShActionMenuOptions,
  target: unknown,
): boolean {
  const c = ctx.ui.choice;
  if (!c?.openMenu || !c.ActionMenu || !c.ActionMenuItem) return false;
  if (!c.ActionMenuBranch && p.actions.some((a) => a.actions)) return false;
  const items = [...hostItems(c, p.actions), ...closing(c, p.closeLabel)];
  const menu = make(c.ActionMenu, { label: p.menuTitle }, ...items);
  return askHost(() => c.openMenu?.(menu, target)) !== null;
}
