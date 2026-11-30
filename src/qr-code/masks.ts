// The eight data masks and the four penalty rules that pick one.
import type { Grid } from "./grid";

type Mask = (row: number, column: number) => boolean;

/** Where each mask, 0 to 7, turns a data module over. */
export const MASKS: readonly Mask[] = [
  (i, j) => (i + j) % 2 === 0,
  (i) => i % 2 === 0,
  (_, j) => j % 3 === 0,
  (i, j) => (i + j) % 3 === 0,
  (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0,
  (i, j) => ((i * j) % 2) + ((i * j) % 3) === 0,
  (i, j) => (((i * j) % 2) + ((i * j) % 3)) % 2 === 0,
  (i, j) => (((i + j) % 2) + ((i * j) % 3)) % 2 === 0,
];

/** A new grid with the mask applied to every module outside the function patterns. */
export function applyMask(grid: Grid, mask: number): Grid {
  const turns = MASKS[mask];
  const dark = grid.dark.map((row, i) =>
    row.map((cell, j) => (grid.fixed[i][j] ? cell : cell !== turns(i, j))),
  );
  return { ...grid, dark };
}

/** The symbol as text, a row per string, "1" dark: the form the penalty rules read. */
export const asText = (grid: Grid) => grid.dark.map((row) => row.map(Number).join(""));

const columnsOf = (rows: string[]) =>
  [...rows[0]].map((_, x) => rows.map((row) => row[x]).join(""));

/** Rule 1: five or more modules of one color in a row or a column, 3 points and 1 per extra. */
export function sameColorRuns(rows: string[]): number {
  let score = 0;
  for (const line of [...rows, ...columnsOf(rows)])
    for (const run of line.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2;
  return score;
}

/** Rule 2: 3 points for each 2 × 2 square of one color, the squares overlapping. */
export function sameColorBlocks(rows: string[]): number {
  let score = 0;
  for (let y = 0; y + 1 < rows.length; y++)
    for (let x = 0; x + 1 < rows.length; x++) {
      const cell = rows[y][x];
      if (rows[y][x + 1] === cell && rows[y + 1][x] === cell && rows[y + 1][x + 1] === cell)
        score += 3;
    }
  return score;
}

// Dark, light, three dark, light, dark, with four light modules on one side. The quiet zone
// around the symbol counts as light.
const FINDER_LIKE = /(?=10111010000|00001011101)/g;

/** Rule 3: 40 points for each line stretch that looks like a finder pattern. */
export function finderLookalikes(rows: string[]): number {
  let found = 0;
  for (const line of [...rows, ...columnsOf(rows)])
    found += `0000${line}0000`.match(FINDER_LIKE)?.length ?? 0;
  return found * 40;
}

/** Rule 4: 10 points for each full 5 % the share of dark modules strays from half. */
export function darkBalance(rows: string[]): number {
  const all = rows.join("");
  const dark = all.split("1").length - 1;
  return Math.floor(Math.abs((dark * 100) / all.length - 50) / 5) * 10;
}

export const penalty = (rows: string[]) =>
  sameColorRuns(rows) + sameColorBlocks(rows) + finderLookalikes(rows) + darkBalance(rows);
