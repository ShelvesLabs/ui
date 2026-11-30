export const ROW = "data-sh-reorder-row";
export const TARGET = "data-sh-reorder-target";
export const LABEL = "data-sh-reorder-label";
export const PLACE = "data-sh-drop-place";

export const noop = () => undefined;

export function sameIds(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

export function identity(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

export function isMoved(order: readonly number[]): boolean {
  return order.some((index, position) => index !== position);
}

// Each item's would-be position, by its index in the items.
export function positionsOf(order: readonly number[]): number[] {
  const positions: number[] = [];
  order.forEach((index, position) => {
    positions[index] = position;
  });
  return positions;
}

// A React key per row: the id, with a counter on a repeated one (a caller error that must not
// throw).
export function rowKeys(ids: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return ids.map((id) => {
    const n = seen.get(id) ?? 0;
    seen.set(id, n + 1);
    return n === 0 ? id : `${id}\u0000${n}`;
  });
}
