import { Children, isValidElement } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { cx } from "../kernel";
import { PlaceContext, edgesOf, featuredEdges, gridOf } from "./place";
import type { CardPlace } from "./place";

/** How {@link ShCardArrangement} sets its cards out. */
export type ShCardLayout = "stack" | "list" | "grid";

/** Props of {@link ShCardArrangement}. */
export interface ShCardArrangementProps {
  /** A `stack` on the panel's side of the space, a `list` or a `grid` in its middle. */
  layout: ShCardLayout;
  /** The cards, in order, usually {@link ShLayerCard}s. */
  children?: ReactNode;
  /**
   * The first card leads: wider and taller in the stack, a larger first line in the list, a row
   * of its own above the grid.
   */
  featured?: boolean;
  /** The grid's columns; by default at most three to a row, the rows as even as they can be. */
  columns?: number;
  /** In the stack and the list: closer cards, whose titles are left out but the leading one's. */
  dense?: boolean;
  /** In the grid: the text under each card's media, or beside it. @default "below" */
  text?: "below" | "beside";
  /** In the stack: the side of the space the cards keep to, the panel's. @default "end" */
  edge?: "start" | "end";
  /** Accessible name of the cards. */
  label?: string;
  /** Added to the arrangement's root. */
  className?: string;
}

const isGrid = (p: ShCardArrangementProps) => p.layout === "grid";

// The cards under a featured one: in the grid it takes a row of its own.
const underFeatured = (p: ShCardArrangementProps) => (isGrid(p) && p.featured === true ? 1 : 0);

function edgesFor(p: ShCardArrangementProps, at: number, count: number) {
  if (!isGrid(p)) return edgesOf(at, count, { columns: 1, rows: count }, false);
  const skip = underFeatured(p);
  if (skip === 1 && at === 0) return featuredEdges(count === 1);
  return edgesOf(at - skip, count - skip, gridOf(count - skip, p.columns), skip === 1);
}

const placeFor = (p: ShCardArrangementProps, at: number, count: number): CardPlace => ({
  edges: edgesFor(p, at, count),
  featured: p.featured === true && at === 0,
  dense: p.dense === true && !isGrid(p),
});

// The grid's columns and rows reach its stylesheet, which fits the blocks to the space.
function gridStyle(p: ShCardArrangementProps, count: number): CSSProperties | undefined {
  if (!isGrid(p) || count === 0) return undefined;
  const grid = gridOf(count - underFeatured(p), p.columns);
  return { "--sh-layer-cols": grid.columns, "--sh-layer-rows": grid.rows } as CSSProperties;
}

const on = (value: boolean | undefined) => (value ? true : undefined);

// What the stylesheet reads off the root, each only where its layout uses it.
const marks = (p: ShCardArrangementProps, count: number) => ({
  "data-sh-featured": on(p.featured && count > 0),
  "data-sh-dense": on(p.dense && !isGrid(p)),
  "data-sh-text": isGrid(p) ? (p.text ?? "below") : undefined,
  "data-sh-edge": p.edge === "start" ? "start" : undefined,
});

const keyOf = (card: ReactNode, at: number) =>
  isValidElement(card) && card.key !== null ? card.key : at;

/**
 * Cards set out in the space of a {@link ShCardLayer}: a stack beside the panel, a list or a grid,
 * the first one leading when `featured`. The widths follow the interface's text size and never
 * pass the space the layer is given. In the grid the blocks fit its height as well as its width.
 * @example
 * <ShCardArrangement layout="stack" featured={playing}>
 *   {games.map((game) => <ShLayerCard key={game.id} name={game.name} onActivate={open} />)}
 * </ShCardArrangement>
 */
export function ShCardArrangement(p: ShCardArrangementProps) {
  const cards = Children.toArray(p.children);
  const count = cards.length;
  return (
    <div
      className={cx("sh-card-arrangement", p.className)}
      data-sh-arrange={p.layout}
      {...marks(p, count)}
      style={gridStyle(p, count)}
    >
      <ShFocusable
        className="sh-card-arrangement__items"
        flow={isGrid(p) ? "grid" : "vertical"}
        aria-label={p.label}
      >
        {cards.map((card, at) => (
          <PlaceContext.Provider key={keyOf(card, at)} value={placeFor(p, at, count)}>
            {card}
          </PlaceContext.Provider>
        ))}
      </ShFocusable>
    </div>
  );
}
