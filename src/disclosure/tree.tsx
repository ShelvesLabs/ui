import { useRef } from "react";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { ShFocusable, focusElement } from "../focus";
import type { ShDirection } from "../focus";
import { ShIcon } from "../icons";
import { useSh } from "../provider";

/** One item of a {@link ShTree}; one with children is a branch. */
export interface ShTreeNode {
  /** Stable key of the item; what `open`, `onSelect` and `selected` use. */
  id: string;
  /** The item's text. */
  label: ReactNode;
  /** An icon before the text. */
  icon?: ReactNode;
  /** Short text at the end of the item (a count, a size). */
  meta?: ReactNode;
  /** The items under a branch. */
  children?: ReadonlyArray<ShTreeNode>;
}

/** Props of {@link ShTree}. */
export interface ShTreeProps {
  /** The first level of items. */
  nodes: ReadonlyArray<ShTreeNode>;
  /** The tree's name ("Folders"). */
  label: string;
  /** The ids of the open branches; the caller holds them. */
  open: ReadonlyArray<string>;
  /** Runs with the new list of open branch ids when one opens or closes. */
  onOpenChange: (open: string[]) => void;
  /** With it, A picks an item, which shows selected; without it, A opens and closes a branch. */
  onSelect?: (id: string) => void;
  /** The id of the item shown as selected. */
  selected?: string;
}

interface Shown {
  node: ShTreeNode;
  level: number;
  parent?: string;
  position: number;
  size: number;
}

const isBranch = (node: ShTreeNode) => Boolean(node.children?.length);

// The items shown, in order: every node of the first level and the children of each open branch.
function shownItems(
  nodes: ReadonlyArray<ShTreeNode>,
  open: ReadonlySet<string>,
  level = 1,
  parent?: string,
): Shown[] {
  return nodes.flatMap((node, at) => {
    const item = { node, level, parent, position: at + 1, size: nodes.length };
    if (!isBranch(node) || !open.has(node.id)) return [item];
    return [item, ...shownItems(node.children ?? [], open, level + 1, node.id)];
  });
}

interface TreeActions {
  open: ReadonlySet<string>;
  toggle: (id: string) => void;
  toParent: (id: string) => void;
  p: ShTreeProps;
}

// The press that opens a closed branch or closes an open one.
function flipOf(node: ShTreeNode, open: ReadonlySet<string>): ShDirection | undefined {
  if (!isBranch(node)) return undefined;
  return open.has(node.id) ? "left" : "right";
}

// Right opens a closed branch, left closes an open one or goes up to the item's parent; anything
// else goes on.
function treeMove(item: Shown, a: TreeActions) {
  const flip = flipOf(item.node, a.open);
  const { parent } = item;
  return (dir: ShDirection) => {
    if (dir === flip) {
      a.toggle(item.node.id);
      return true;
    }
    if (dir !== "left" || !parent) return false;
    a.toParent(parent);
    return true;
  };
}

function activation(node: ShTreeNode, a: TreeActions) {
  const { onSelect } = a.p;
  if (onSelect) return () => onSelect(node.id);
  return isBranch(node) ? () => a.toggle(node.id) : undefined;
}

// What assistive technology hears of an item's state, and the row's selected mark.
function itemState(node: ShTreeNode, a: TreeActions) {
  const picked = a.p.onSelect ? node.id === a.p.selected : undefined;
  return {
    "aria-expanded": isBranch(node) ? a.open.has(node.id) : undefined,
    "aria-selected": picked,
    "data-sh-selected": picked ? "true" : undefined,
  };
}

// The twist turns a branch for a pointer too, where A picks the item.
function Twist(p: { node: ShTreeNode; a: TreeActions }) {
  if (!isBranch(p.node)) return <span className="sh-tree__twist" aria-hidden="true" />;
  const turn = (e: MouseEvent) => {
    e.stopPropagation();
    p.a.toggle(p.node.id);
  };
  return (
    <span className="sh-tree__twist" aria-hidden="true" onClick={turn}>
      <ShIcon name="chevron" />
    </span>
  );
}

function TreeItem(p: { item: Shown; a: TreeActions }) {
  const { node, level } = p.item;
  return (
    <ShFocusable
      className="sh-row sh-tree__item"
      role="treeitem"
      aria-level={level}
      aria-posinset={p.item.position}
      aria-setsize={p.item.size}
      {...itemState(node, p.a)}
      data-sh-tree-id={node.id}
      style={{ "--sh-indent": level - 1 } as CSSProperties}
      focusable
      onActivate={activation(node, p.a)}
      onDirection={treeMove(p.item, p.a)}
    >
      <Twist node={node} a={p.a} />
      {node.icon ? <span className="sh-row__icon">{node.icon}</span> : null}
      <span className="sh-row__text">
        <span className="sh-row__label">{node.label}</span>
      </span>
      {node.meta != null ? <span className="sh-row__meta">{node.meta}</span> : null}
    </ShFocusable>
  );
}

/** A tree of items, each a focus stop drawn as a row one step further in per level: right and left
 *
 * @example
 * <ShTree label="Folders" nodes={folders} open={open} onOpenChange={setOpen} onSelect={choose} selected={chosen} />
 *  open and close a branch, and left goes up to the parent. */
export function ShTree(p: ShTreeProps) {
  const { ui } = useSh();
  const root = useRef<HTMLElement>(null);
  const open = new Set(p.open);
  const toggle = (id: string) =>
    p.onOpenChange(open.has(id) ? p.open.filter((o) => o !== id) : [...p.open, id]);
  const toParent = (id: string) => {
    const items = root.current?.querySelectorAll<HTMLElement>("[data-sh-tree-id]") ?? [];
    focusElement(
      ui,
      Array.from(items).find((el) => el.dataset.shTreeId === id),
    );
  };
  const actions = { open, toggle, toParent, p };
  return (
    <ShFocusable
      className="sh-tree"
      role="tree"
      aria-label={p.label}
      flow="vertical"
      elementRef={root}
    >
      {shownItems(p.nodes, open).map((item) => (
        <TreeItem key={item.node.id} item={item} a={actions} />
      ))}
    </ShFocusable>
  );
}
