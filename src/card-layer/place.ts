// Where each card sits in its arrangement, and the layer's way back, shared with the cards.
import { createContext } from "react";
import type { ShDirection } from "../focus";
import type { ShColumnSpace } from "../navigation/sidecar-column";
import { firstStop } from "../navigation/stops";

/** A card's place: the arrangement's edges it touches, whether it leads, whether the cards are
 * dense, and in a panel the direction away from the Quick Access panel, which opens its column. */
export interface CardPlace {
  readonly edges: ReadonlySet<ShDirection>;
  readonly featured: boolean;
  readonly dense: boolean;
  readonly opens?: ShDirection;
}

/** The layer around the cards: its space, the directions that lead back from an edge and the way
 *  back, and the card a flyout is open from. */
export interface LayerWay {
  readonly space: ShColumnSpace;
  readonly back: ReadonlyArray<ShDirection>;
  leave(): void;
  readonly opened: string | null;
  open(card: string | null): void;
}

export const firstCard = (root: HTMLElement | null) =>
  root?.querySelector<HTMLElement>(".sh-layer-card.sh-focusable") ?? firstStop(root);

const EVERY_EDGE: ReadonlySet<ShDirection> = new Set(["up", "down", "left", "right"]);

// A card outside an arrangement is alone, so it touches every edge.
export const PlaceContext = /* @__PURE__ */ createContext<CardPlace>({
  edges: EVERY_EDGE,
  featured: false,
  dense: false,
});

export const LayerContext = /* @__PURE__ */ createContext<LayerWay | null>(null);

/** The rows and columns of the cards, a featured card left out. */
export interface Grid {
  readonly columns: number;
  readonly rows: number;
}

// At most three cards to a row, and the rows as even as they can be.
export function gridOf(count: number, columns?: number): Grid {
  const shown = Math.max(1, count);
  const across = columns ?? Math.ceil(shown / Math.ceil(shown / 3));
  return { columns: across, rows: Math.ceil(shown / across) };
}

const inRow = (col: number, grid: Grid, last: boolean): ShDirection[] => [
  ...(col === 0 ? (["left"] as const) : []),
  ...(col === grid.columns - 1 || last ? (["right"] as const) : []),
];

const inColumn = (row: number, grid: Grid, under: boolean): ShDirection[] => [
  ...(row === 0 && !under ? (["up"] as const) : []),
  ...(row === grid.rows - 1 ? (["down"] as const) : []),
];

/** The edges the card at `at` of `count` touches; `under` when a featured row sits above them. */
export function edgesOf(at: number, count: number, grid: Grid, under: boolean) {
  const col = at % grid.columns;
  const row = Math.floor(at / grid.columns);
  return new Set([...inRow(col, grid, at === count - 1), ...inColumn(row, grid, under)]);
}

/** A featured card on a row of its own above the others: down is an edge only when it is alone. */
export const featuredEdges = (alone: boolean): ReadonlySet<ShDirection> =>
  new Set<ShDirection>(alone ? ["up", "down", "left", "right"] : ["up", "left", "right"]);
