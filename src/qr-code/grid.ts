// The module grid: the function patterns stamped from molds, the reserved format and version
// areas, and the path the data bits follow through what is left.
import { binary } from "./bits";
import type { ShQrLevel } from "./blocks";

/** A module's column and row. A negative value counts from the far edge: -1 is the last one. */
export type Point = readonly [x: number, y: number];

export interface Grid {
  size: number;
  dark: boolean[][];
  /** Modules of a function pattern or a reserved area, which the data and the mask leave alone. */
  fixed: boolean[][];
}

// Molds, a row per string, "1" dark. The finder carries its light separator around it, so it is
// stamped one module up and to the left of its corner and the grid's edges cut what falls outside.
const FINDER = [
  "000000000",
  "011111110",
  "010000010",
  "010111010",
  "010111010",
  "010111010",
  "010000010",
  "011111110",
  "000000000",
];
const ALIGNMENT = ["11111", "10001", "10101", "10001", "11111"];
const DARK_MODULE = ["1"];

// The centers' rows and columns of the alignment patterns, versions 1 to 10.
// biome-ignore format: a table
const ALIGNMENT_CENTERS = [
  [], [6, 18], [6, 22], [6, 26], [6, 30],
  [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
];

// The format information's two copies, most significant bit first: around the top left finder,
// then up the column by the bottom left finder and along the row under the top right one.
// biome-ignore format: a table
const FORMAT_NEAR: Point[] = [
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [7, 8], [8, 8],
  [8, 7], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
];
// biome-ignore format: a table
const FORMAT_FAR: Point[] = [
  [8, -1], [8, -2], [8, -3], [8, -4], [8, -5], [8, -6], [8, -7],
  [-8, 8], [-7, 8], [-6, 8], [-5, 8], [-4, 8], [-3, 8], [-2, 8], [-1, 8],
];

// The version information from version 7, most significant bit first: the block above the bottom
// left finder, six columns of three, and its mirror left of the top right finder.
// biome-ignore format: a table
const VERSION_BELOW: Point[] = [
  [5, -9], [5, -10], [5, -11], [4, -9], [4, -10], [4, -11],
  [3, -9], [3, -10], [3, -11], [2, -9], [2, -10], [2, -11],
  [1, -9], [1, -10], [1, -11], [0, -9], [0, -10], [0, -11],
];
const VERSION_RIGHT: Point[] = VERSION_BELOW.map(([x, y]) => [y, x]);

const FORMAT_GENERATOR = 0b10100110111;
const FORMAT_XOR = 0b101010000010010;
const VERSION_GENERATOR = 0b1111100100101;
const LEVEL_CODE: Record<ShQrLevel, number> = { L: 0b01, M: 0b00, Q: 0b11, H: 0b10 };

const blank = (size: number) =>
  Array.from({ length: size }, () => Array<boolean>(size).fill(false));

const resolve = (n: number, size: number) => (n < 0 ? size + n : n);

function stamp(grid: Grid, mold: string[], left: number, top: number) {
  mold.forEach((line, dy) => {
    [...line].forEach((cell, dx) => {
      const x = left + dx;
      const y = top + dy;
      if (x < 0 || y < 0 || x >= grid.size || y >= grid.size) return;
      grid.dark[y][x] = cell === "1";
      grid.fixed[y][x] = true;
    });
  });
}

// Marks the points as part of a function pattern, drawn with `bits`, light where none are given.
function reserve(grid: Grid, points: readonly Point[], bits = "") {
  points.forEach(([px, py], i) => {
    const x = resolve(px, grid.size);
    const y = resolve(py, grid.size);
    grid.dark[y][x] = bits[i] === "1";
    grid.fixed[y][x] = true;
  });
}

// A BCH code word: the value, then the remainder of value × x^degree by the generator.
function withCheck(value: number, generator: number): number {
  const degree = 31 - Math.clz32(generator);
  let rest = value << degree;
  for (let bit = 31 - Math.clz32(rest); bit >= degree; bit--)
    if (rest & (1 << bit)) rest ^= generator << (bit - degree);
  return (value << degree) | rest;
}

/** A copy of the grid with `bits` ("0" and "1") drawn at `points`, in order. */
export function paint(grid: Grid, points: readonly Point[], bits: string): Grid {
  const dark = grid.dark.map((row) => row.slice());
  points.forEach(([x, y], i) => {
    dark[resolve(y, grid.size)][resolve(x, grid.size)] = bits[i] === "1";
  });
  return { ...grid, dark };
}

/** Everything but the data and the format bits: finders, separators, timing, alignment, the dark
 *  module and, from version 7, the version bits. */
export function functionGrid(version: number): Grid {
  const size = 17 + 4 * version;
  const grid: Grid = { size, dark: blank(size), fixed: blank(size) };
  const timing = "10".repeat(size).slice(0, size);
  stamp(grid, [timing], 0, 6);
  stamp(grid, [...timing], 6, 0);
  stamp(grid, FINDER, -1, -1);
  stamp(grid, FINDER, size - 8, -1);
  stamp(grid, FINDER, -1, size - 8);
  const centers = ALIGNMENT_CENTERS[version - 1];
  const last = centers[centers.length - 1];
  for (const y of centers)
    for (const x of centers) {
      const onFinder = (x === 6 && y === 6) || (x === 6 && y === last) || (x === last && y === 6);
      if (!onFinder) stamp(grid, ALIGNMENT, x - 2, y - 2);
    }
  stamp(grid, DARK_MODULE, 8, size - 8);
  reserve(grid, FORMAT_NEAR);
  reserve(grid, FORMAT_FAR);
  if (version >= 7) {
    const bits = binary(withCheck(version, VERSION_GENERATOR), 18);
    reserve(grid, VERSION_BELOW, bits);
    reserve(grid, VERSION_RIGHT, bits);
  }
  return grid;
}

/** The free modules in the order the data fills them: two columns at a time from the right,
 *  up then down in turn, the right column of the pair first, the vertical timing column skipped. */
export function dataPath(grid: Grid): Point[] {
  const path: Point[] = [];
  let upward = true;
  for (let column = grid.size - 1; column >= 1; column -= 2) {
    const right = column <= 6 ? column - 1 : column;
    for (let step = 0; step < grid.size; step++) {
      const y = upward ? grid.size - 1 - step : step;
      for (const x of [right, right - 1]) if (!grid.fixed[y][x]) path.push([x, y]);
    }
    upward = !upward;
  }
  return path;
}

/** A copy of the grid with the format bits for this level and mask in both copies. */
export function withFormat(grid: Grid, level: ShQrLevel, mask: number): Grid {
  const bits = binary(
    withCheck((LEVEL_CODE[level] << 3) | mask, FORMAT_GENERATOR) ^ FORMAT_XOR,
    15,
  );
  return paint(paint(grid, FORMAT_NEAR, bits), FORMAT_FAR, bits);
}
