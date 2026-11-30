// A QR symbol (ISO/IEC 18004) in byte mode, versions 1 to 10, which hold up to 271 bytes at
// level L and 119 at H: enough for an address or a pairing code.
import { binary, dataCodewords, fits } from "./bits";
import { MAX_VERSION, dataCapacity, finalCodewords } from "./blocks";
import type { ShQrLevel } from "./blocks";
import { dataPath, functionGrid, paint, withFormat } from "./grid";
import type { Grid, Point } from "./grid";
import { MASKS, applyMask, asText, penalty } from "./masks";

export type { ShQrLevel } from "./blocks";

const layouts = new Map<number, { grid: Grid; path: Point[] }>();

// The function patterns and the data path depend only on the version, so each is built once.
function layoutOf(version: number) {
  let layout = layouts.get(version);
  if (!layout) {
    const grid = functionGrid(version);
    layout = { grid, path: dataPath(grid) };
    layouts.set(version, layout);
  }
  return layout;
}

/** The modules of the smallest symbol from version 1 to 10 that holds `text` as UTF-8, dark as
 *  true, rows top to bottom; undefined when the text is too long. A mask may be forced. */
export function encodeQr(
  text: string,
  level: ShQrLevel = "M",
  mask?: number,
): boolean[][] | undefined {
  const bytes = new TextEncoder().encode(text);
  let version = 1;
  while (version <= MAX_VERSION && !fits(bytes.length, version, dataCapacity(version, level)))
    version++;
  if (version > MAX_VERSION) return undefined;

  const data = dataCodewords(bytes, version, dataCapacity(version, level));
  const words = finalCodewords(data, version, level);
  const { grid, path } = layoutOf(version);
  // The modules the codewords do not reach are the remainder bits, left light.
  const bits = words.map((word) => binary(word, 8)).join("");
  const filled = paint(grid, path, bits.padEnd(path.length, "0"));

  const masks = mask === undefined ? MASKS.map((_, n) => n) : [mask];
  const symbols = masks.map((n) => withFormat(applyMask(filled, n), level, n));
  const scores = symbols.map((symbol) => penalty(asText(symbol)));
  return symbols[scores.indexOf(Math.min(...scores))].dark;
}
