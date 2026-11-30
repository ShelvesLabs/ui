import { describe, expect, it } from "vitest";
import { ShQrCode, encodeQr } from "../src/qr-code";
import type { ShQrLevel } from "../src/qr-code";
import { checkBytes } from "../src/qr-code/blocks";
import { dataPath, functionGrid } from "../src/qr-code/grid";
import {
  darkBalance,
  finderLookalikes,
  sameColorBlocks,
  sameColorRuns,
} from "../src/qr-code/masks";
import * as library from "../src";
import * as entry from "../src/qr-code";
import symbols from "./fixtures/qr-symbols.json";
import { render, withProvider } from "./helpers";

// Symbols made by an independent encoder for the same text, level and mask, one row of modules
// per string, dark as 1. Each text fills its symbol to the last data bit, so the two encoders
// cannot differ by a padding choice the standard leaves open.
interface Reference {
  text: string;
  level: ShQrLevel;
  mask: number;
  version: number;
  rows: string[];
}

const asRows = (modules: boolean[][]) =>
  modules.map((row) => row.map((d) => (d ? "1" : "0")).join(""));

describe("QR code", () => {
  it("offers the code on its own entry, apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual(["ShQrCode", "encodeQr"]);
    for (const name of Object.keys(entry)) expect(name in library, name).toBe(false);
  });

  it("computes the standard's check bytes", () => {
    // The worked example of the standard's annex: "01234567" at version 1, level M.
    const data = [16, 32, 12, 86, 97, 128, 236, 17, 236, 17, 236, 17, 236, 17, 236, 17];
    expect(checkBytes(data, 10)).toEqual([165, 36, 212, 193, 237, 54, 199, 135, 44, 85]);
  });

  for (const ref of symbols as Reference[]) {
    it(`draws every module of version ${ref.version} at level ${ref.level}, mask ${ref.mask}`, () => {
      const modules = encodeQr(ref.text, ref.level, ref.mask);
      expect(modules?.length).toBe(17 + 4 * ref.version);
      expect(asRows(modules ?? [])).toEqual(ref.rows);
    });
  }

  it("fills version 1 two columns at a time from the bottom right, around the function patterns", () => {
    const path = dataPath(functionGrid(1));
    expect(path).toHaveLength(26 * 8);
    // Up the first pair from the bottom to the separator under the top right finder, then down.
    const firstPair = [];
    for (let y = 20; y >= 9; y--) firstPair.push([20, y], [19, y]);
    expect(path.slice(0, 26)).toEqual([...firstPair, [18, 9], [17, 9]]);
    // The fifth pair runs the full height, stepping over the horizontal timing row.
    expect(path.slice(122, 126)).toEqual([
      [12, 7],
      [11, 7],
      [12, 5],
      [11, 5],
    ]);
    // The vertical timing column is never data; the last pair ends down at the bottom left finder.
    expect(path.some(([x]) => x === 6)).toBe(false);
    expect(path.slice(-2)).toEqual([
      [1, 12],
      [0, 12],
    ]);
  });

  it("scores runs of five or more modules of one color, in rows and columns", () => {
    const checker = (y: number) =>
      Array.from({ length: 7 }, (_, x) => ((x + y) % 2 === 0 ? "1" : "0")).join("");
    const rows = ["1111111", ...[1, 2, 3, 4, 5, 6].map(checker)];
    expect(sameColorRuns(rows)).toBe(5);
    const columns = [...rows[0]].map((_, x) => rows.map((row) => row[x]).join(""));
    expect(sameColorRuns(columns)).toBe(5);
    expect(sameColorRuns(["11110", "00001", "11110", "00001", "11110"])).toBe(0);
  });

  it("scores every 2 by 2 square of one color, overlapping ones included", () => {
    expect(sameColorBlocks(["111", "111", "010"])).toBe(6);
    expect(sameColorBlocks(["000", "000", "001"])).toBe(9);
    expect(sameColorBlocks(["010", "101", "010"])).toBe(0);
  });

  it("scores a finder-like stretch once for each side with four light modules, the quiet zone included", () => {
    const light = (width: number) => "0".repeat(width);
    const middle = [light(7), light(7), light(7), "1011101", light(7), light(7), light(7)];
    expect(finderLookalikes(middle)).toBe(80);
    const darkBefore = Array.from({ length: 12 }, (_, y) => (y === 5 ? "110111010000" : light(12)));
    expect(finderLookalikes(darkBefore)).toBe(40);
    expect(finderLookalikes(Array.from({ length: 7 }, () => light(7)))).toBe(0);
  });

  it("scores the share of dark modules by each full 5 % away from half", () => {
    const withDark = (count: number) => {
      const all = "1".repeat(count) + "0".repeat(100 - count);
      return Array.from({ length: 10 }, (_, y) => all.slice(y * 10, y * 10 + 10));
    };
    expect(darkBalance(withDark(50))).toBe(0);
    expect(darkBalance(withDark(54))).toBe(0);
    expect(darkBalance(withDark(55))).toBe(10);
    expect(darkBalance(withDark(40))).toBe(20);
    expect(darkBalance(withDark(30))).toBe(40);
  });

  it("picks the smallest version that holds the text, and none past version 10", () => {
    expect(encodeQr("HELLO")?.length).toBe(21);
    expect(encodeQr("x".repeat(213), "M")?.length).toBe(57);
    expect(encodeQr("x".repeat(214), "M")).toBeUndefined();
    expect(encodeQr("x".repeat(271), "L")?.length).toBe(57);
  });

  it("chooses a mask by the standard's penalties when none is forced", () => {
    const chosen = encodeQr("https://example.org/guide");
    const forced = Array.from({ length: 8 }, (_, mask) =>
      asRows(encodeQr("https://example.org/guide", "M", mask) ?? []),
    );
    expect(forced).toContainEqual(asRows(chosen ?? []));
  });

  it("draws the code as one path on white, named by its label, or the fallback", () => {
    const { container } = render(
      withProvider(
        <>
          <ShQrCode value="https://example.org" label="Scan to open the guide" size={120} />
          <ShQrCode value={"x".repeat(400)} label="Too long" fallback={<span>example.org</span>} />
        </>,
      ),
    );
    const svg = container.querySelector("svg.sh-qr");
    expect(svg?.getAttribute("role")).toBe("img");
    expect(svg?.getAttribute("aria-label")).toBe("Scan to open the guide");
    expect(svg?.getAttribute("width")).toBe("120");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 33 33");
    expect(svg?.querySelectorAll("path")).toHaveLength(1);
    expect(svg?.querySelector("rect")?.getAttribute("fill")).toBe("#fff");
    expect(container.querySelectorAll("svg")).toHaveLength(1);
    expect(container.textContent).toContain("example.org");
  });
});
