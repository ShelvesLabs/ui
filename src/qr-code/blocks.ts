// How a version and a level split the codewords into blocks, and each block's Reed–Solomon check
// codewords over GF(256), as ISO/IEC 18004 defines them.

/** Error-correction level: how much of the code may be lost and still read, from `L` (about 7%) to `H` (about 30%). */
export type ShQrLevel = "L" | "M" | "Q" | "H";

const LEVELS: ShQrLevel[] = ["L", "M", "Q", "H"];

// One row per version from 1 to 10, one entry per level in the order L, M, Q, H: check codewords
// per block, the number of short blocks, their data codewords, and the number of long blocks, which
// hold one data codeword more.
// biome-ignore format: a table
const BLOCKS: (readonly [number, number, number, number])[][] = [
  [[7, 1, 19, 0], [10, 1, 16, 0], [13, 1, 13, 0], [17, 1, 9, 0]],
  [[10, 1, 34, 0], [16, 1, 28, 0], [22, 1, 22, 0], [28, 1, 16, 0]],
  [[15, 1, 55, 0], [26, 1, 44, 0], [18, 2, 17, 0], [22, 2, 13, 0]],
  [[20, 1, 80, 0], [18, 2, 32, 0], [26, 2, 24, 0], [16, 4, 9, 0]],
  [[26, 1, 108, 0], [24, 2, 43, 0], [18, 2, 15, 2], [22, 2, 11, 2]],
  [[18, 2, 68, 0], [16, 4, 27, 0], [24, 4, 19, 0], [28, 4, 15, 0]],
  [[20, 2, 78, 0], [18, 4, 31, 0], [18, 2, 14, 4], [26, 4, 13, 1]],
  [[24, 2, 97, 0], [22, 2, 38, 2], [22, 4, 18, 2], [26, 4, 14, 2]],
  [[30, 2, 116, 0], [22, 3, 36, 2], [20, 4, 16, 4], [24, 4, 12, 4]],
  [[18, 2, 68, 2], [26, 4, 43, 1], [24, 6, 19, 2], [28, 6, 15, 2]],
];

export const MAX_VERSION = BLOCKS.length;

/** The data codewords of each block, in order, and the check codewords every block carries. */
export function blockLayout(version: number, level: ShQrLevel) {
  const [check, short, size, long] = BLOCKS[version - 1][LEVELS.indexOf(level)];
  const sizes = [...Array(short).fill(size), ...Array(long).fill(size + 1)] as number[];
  return { sizes, check };
}

export const dataCapacity = (version: number, level: ShQrLevel) =>
  blockLayout(version, level).sizes.reduce((sum, size) => sum + size, 0);

// GF(256) with the field polynomial x^8 + x^4 + x^3 + x^2 + 1 and 2 as the primitive element.
const EXP = new Uint8Array(255);
const LOG = new Uint8Array(256);
for (let power = 0, value = 1; power < 255; power++) {
  EXP[power] = value;
  LOG[value] = power;
  value <<= 1;
  if (value > 255) value ^= 0x11d;
}

const times = (a: number, b: number) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

const generators = new Map<number, Uint8Array>();

// (x - 2^0)(x - 2^1)…(x - 2^(degree-1)), highest power first.
function generator(degree: number): Uint8Array {
  const known = generators.get(degree);
  if (known) return known;
  let poly = Uint8Array.of(1);
  for (let root = 0; root < degree; root++) {
    const next = new Uint8Array(poly.length + 1);
    poly.forEach((coef, i) => {
      next[i] ^= coef;
      next[i + 1] ^= times(coef, EXP[root]);
    });
    poly = next;
  }
  generators.set(degree, poly);
  return poly;
}

/** The check codewords of one block: the remainder of the data, times x^count, by the generator. */
export function checkBytes(data: ArrayLike<number>, count: number): number[] {
  const divisor = generator(count);
  const work = new Uint8Array(data.length + count);
  work.set(Array.from(data));
  for (let i = 0; i < data.length; i++) {
    const lead = work[i];
    if (lead === 0) continue;
    for (let j = 1; j <= count; j++) work[i + j] ^= times(divisor[j], lead);
  }
  return Array.from(work.subarray(data.length));
}

// Reads a matrix of blocks column by column, skipping the short blocks' missing last codeword.
function byColumns(blocks: number[][]): number[] {
  const out: number[] = [];
  const width = Math.max(...blocks.map((block) => block.length));
  for (let column = 0; column < width; column++)
    for (const block of blocks) if (column < block.length) out.push(block[column]);
  return out;
}

/** The codewords in the order they go into the symbol: the data blocks interleaved, then their
 *  check codewords interleaved. */
export function finalCodewords(data: number[], version: number, level: ShQrLevel): number[] {
  const { sizes, check } = blockLayout(version, level);
  let start = 0;
  const blocks = sizes.map((size) => data.slice(start, (start += size)));
  return [...byColumns(blocks), ...byColumns(blocks.map((block) => checkBytes(block, check)))];
}
