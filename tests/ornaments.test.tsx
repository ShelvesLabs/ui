import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import * as library from "../src";
import { ShPageShell, ShQamHeader } from "../src";
import * as entry from "../src/ornaments";
import { ShOrnament, ShOrnamentLine, ShScatter, readShSymbols } from "../src/ornaments";
import type { ShOrnamentCorner, ShScatterProps, ShSymbols } from "../src/ornaments";
import { click, otherDocument, readCss, render, withProvider } from "./helpers";

const svg = (content: string, before = "") =>
  `${before}<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${content}</svg>`;
const symbol = (content: string, id = "star") =>
  `<symbol id="${id}" viewBox="0 0 30 20">${content}</symbol>`;
const read = (text: string) => readShSymbols(text) as ShSymbols;

const STAR = svg(
  symbol(
    '<defs><linearGradient id="gold"><stop stop-color="#fc0"/></linearGradient></defs>' +
      '<path d="M0 0h30v20z" fill="url(#gold)"/><g id="dot"><circle r="2" fill="#fff"/></g>' +
      '<use href="#dot" x="4"/><use xlink:href="#dot" x="8"/>',
  ) + symbol("<rect width='4' height='4'/>", "moon"),
);
const symbols = read(STAR);

const sheets = (doc: Document = document) => doc.querySelectorAll("[data-sh-symbols-holders]");
const drawings = (container: Element) => container.querySelectorAll("svg.sh-ornament");
const targetOf = (drawing: Element) => {
  const href = drawing.querySelector("use")?.getAttribute("href") as string;
  return drawing.ownerDocument.getElementById(href.slice(1));
};

describe("Ornaments", () => {
  it("offers its pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual([
      "ShOrnament",
      "ShOrnamentLine",
      "ShScatter",
      "readShSymbols",
    ]);
    for (const name of Object.keys(entry)) expect(name in library, name).toBe(false);
  });
});

describe("Reading symbols", () => {
  it("knows each symbol and its proportions", () => {
    expect([...symbols.ratios]).toEqual([
      ["star", 1.5],
      ["moon", 1.5],
    ]);
    expect(read(svg("<symbol id='a'><path d='M0 0'/></symbol>")).ratios.get("a")).toBe(1);
  });

  it.each([
    ["no SVG", "a letter"],
    ["a broken SVG", '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="a">'],
    ["another document", "<html><body/></html>"],
    ["no symbols", svg("")],
    ["a drawing outside a symbol", svg(`${symbol("")}<path d="M0 0"/>`)],
    ["a symbol without an id", svg("<symbol><path d='M0 0'/></symbol>")],
    ["a script", svg(symbol("<script>1</script>"))],
    ["a style sheet", svg(symbol("<style>*{color:red}</style>"))],
    ["an image", svg(symbol("<image href='#a'/>"))],
    ["a text", svg(symbol("<text>Sale</text>"))],
    ["another language's element", svg(symbol("<p xmlns='http://www.w3.org/1999/xhtml'/>"))],
    ["an animation", svg(symbol("<path d='M0 0'><animate attributeName='x'/></path>"))],
    ["a handler", svg(symbol("<path d='M0 0' onclick='go()'/>"))],
    ["a style", svg(symbol("<path d='M0 0' style='fill:red'/>"))],
    ["a class", svg(symbol("<path d='M0 0' class='client'/>"))],
    ["an address in a link", svg(symbol("<use href='https://example.org/a.svg#a'/>"))],
    ["a file in a link", svg(symbol("<use xlink:href='a.svg#a'/>"))],
    [
      "a file in a link by another prefix",
      svg(symbol("<use xmlns:k='http://www.w3.org/1999/xlink' k:href='a.svg#a'/>")),
    ],
    ["an address in a fill", svg(symbol("<path d='M0 0' fill='url(//example.org/a)'/>"))],
    ["a file in a fill", svg(symbol("<path d='M0 0' fill='url(a.svg#a)'/>"))],
    ["a quoted address", svg(symbol("<path d='M0 0' fill='url(\"a.svg\")'/>"))],
    ["an escaped address", svg(symbol("<path d='M0 0' fill='u\\72l(a.svg)'/>"))],
    ["a document type", svg(symbol("<path d='M0 0'/>"), "<!DOCTYPE svg [<!ENTITY a 'b'>]>")],
  ])("refuses the whole text for %s", (_, text) => {
    expect(readShSymbols(text)).toBeNull();
  });
});

describe("An ornament on a corner", () => {
  const corner = (at?: ShOrnamentCorner, name = "star", from: ShSymbols | null = symbols) =>
    withProvider(<ShOrnament symbols={from} name={name} corner={at} className="big" />);

  it("draws its symbol on the corner it is given", () => {
    for (const at of ["top-left", "top-right", "bottom-left", "bottom-right"] as const) {
      const { container, unmount } = render(corner(at));
      const [drawing] = drawings(container);
      expect(drawing.getAttribute("data-sh-corner")).toBe(at);
      expect(drawing.classList).toContain("big");
      expect((drawing as SVGElement).style.aspectRatio).toMatch(/^1\.5/);
      expect(targetOf(drawing)?.localName).toBe("symbol");
      unmount();
    }
  });

  it("draws nothing without a corner, a symbol or a text", () => {
    for (const element of [corner(), corner("top-left", "sun"), corner("top-left", "star", null)]) {
      const { container } = render(element);
      expect(drawings(container)).toHaveLength(0);
      expect(sheets()).toHaveLength(0);
    }
  });

  it("is no stop, takes no pointer and has no name", () => {
    const { container } = render(corner("top-left"));
    const [drawing] = drawings(container);
    expect(drawing.getAttribute("aria-hidden")).toBe("true");
    expect(drawing.getAttribute("focusable")).toBe("false");
    expect(container.querySelector("[tabindex], title")).toBeNull();
    const css = readCss("base.css");
    expect(css).toMatch(/\.sh-ornament \{[^}]*pointer-events: none;/);
    expect(css).toMatch(/\.sh-ornament\[data-sh-corner\] \{ position: absolute; z-index: 1;/);
  });
});

describe("Ornaments along a line", () => {
  const names = (container: Element) =>
    Array.from(drawings(container), (drawing) => targetOf(drawing)?.id.split("-").pop());

  it("repeats the names it knows, in their order, after the text", () => {
    const { container } = render(
      withProvider(
        <ShOrnamentLine symbols={symbols} names={["star", "sun", "moon"]} repeat={2}>
          Weather
        </ShOrnamentLine>,
      ),
    );
    expect(names(container)).toEqual(["star", "moon", "star", "moon"]);
    const line = container.querySelector(".sh-ornament-line");
    expect(line?.firstElementChild?.textContent).toBe("Weather");
    expect(line?.lastElementChild?.className).toBe("sh-ornament-line__room");
  });

  it("dresses a panel's title and a page's without changing what they say", () => {
    const title = (
      <ShOrnamentLine symbols={symbols} names={["star"]}>
        Weather
      </ShOrnamentLine>
    );
    const { container } = render(
      withProvider(
        <>
          <ShQamHeader title={title} />
          <ShPageShell title={title} />
        </>,
      ),
    );
    for (const heading of container.querySelectorAll("h1, h2")) {
      expect(heading.textContent).toBe("Weather");
      expect(drawings(heading)).toHaveLength(1);
    }
  });

  it("keeps the text mounted when the symbols come and go", () => {
    const line = (from: ShSymbols | null) =>
      withProvider(
        <ShOrnamentLine symbols={from} names={["star"]}>
          <b>Weather</b>
        </ShOrnamentLine>,
      );
    const { container, rerender } = render(line(null));
    const text = container.querySelector("b");
    rerender(line(symbols));
    expect(drawings(container)).toHaveLength(1);
    rerender(line(null));
    expect(drawings(container)).toHaveLength(0);
    expect(container.querySelector("b")).toBe(text);
  });
});

describe("Shapes behind a box's content", () => {
  const scatter = (p: Partial<ShScatterProps> = {}) =>
    withProvider(<ShScatter symbols={symbols} names={["star", "moon"]} {...p} />);
  const uses = (container: Element) => Array.from(container.querySelectorAll(".sh-scatter use"));

  it("draws 60 at most, from a count or from places", () => {
    const places = Array.from({ length: 61 }, (_, at) => ({ x: at / 61, y: 0.5 }));
    for (const [p, drawnCount] of [
      [{ count: 0 }, 0],
      [{}, 40],
      [{ count: 60 }, 60],
      [{ count: 61 }, 60],
      [{ places }, 60],
      [{ places: places.slice(0, 3) }, 3],
    ] as const) {
      const { container } = render(scatter(p));
      expect(uses(container)).toHaveLength(drawnCount);
    }
  });

  it("puts each shape in the same place in every draw", () => {
    const first = render(scatter({ count: 60 }));
    const drawn = first.container.innerHTML;
    first.rerender(scatter({ count: 60 }));
    expect(first.container.innerHTML).toBe(drawn);
    const fewer = uses(render(scatter({ count: 12 })).container).map((use) => use.outerHTML);
    expect(uses(first.container).map((use) => use.outerHTML)).toEqual(
      expect.arrayContaining(fewer),
    );
    const spots = uses(first.container).map((use) => use.getAttribute("x"));
    expect(new Set(spots).size).toBe(60);
    for (const spot of spots) expect(Number.parseFloat(spot as string)).toBeLessThan(100);
  });

  it("takes the places and the sizes it is given, the names in turn", () => {
    const places = [
      { x: 0.25, y: 0.5, size: 0.5 },
      { x: 1, y: 0 },
    ];
    const [a, b] = uses(render(scatter({ places })).container);
    const box = (use: Element) => ["x", "y", "width", "height"].map((k) => use.getAttribute(k));
    expect(box(a)).toEqual(["25%", "50%", "0.5em", "0.5em"]);
    expect(box(b)).toEqual(["100%", "0%", "1em", "1em"]);
    expect([a, b].map((use) => use.getAttribute("href")?.split("-").pop())).toEqual([
      "star",
      "moon",
    ]);
  });

  it("draws nothing without a symbol it knows", () => {
    for (const p of [{ symbols: null }, { names: ["sun"] }, { names: [] }]) {
      expect(render(scatter(p)).container.querySelector("svg")).toBeNull();
      expect(sheets()).toHaveLength(0);
    }
  });

  it("schedules nothing and moves nothing", () => {
    const timers = [
      vi.spyOn(window, "setTimeout"),
      vi.spyOn(window, "setInterval"),
      vi.spyOn(window, "requestAnimationFrame"),
    ];
    const { container, unmount } = render(scatter({ count: 60 }));
    const drawing = container.querySelector(".sh-scatter") as Element;
    expect(drawing.getAttribute("aria-hidden")).toBe("true");
    unmount();
    for (const timer of timers) {
      expect(timer).not.toHaveBeenCalled();
      timer.mockRestore();
    }
    expect(readCss("base.css")).toMatch(
      /\.sh-scatter \{[^}]*z-index: -1; width: 100%; height: calc\(100% - var\(--sh-scatter-top\)\); overflow: hidden;/,
    );
    const own = readCss("base.css").match(/\.sh-(scatter|ornament)[^{]*\{[^}]*\}/g) ?? [];
    expect(own.length).toBeGreaterThan(5);
    for (const rule of own) expect(rule).not.toMatch(/animation|transition|will-change/);
  });
});

describe("Symbols in a document", () => {
  const star = <ShOrnament symbols={symbols} name="star" corner="top-left" />;

  it("are held once and leave with the last piece, however often", () => {
    const before = document.body.innerHTML;
    for (let time = 0; time < 10; time++) {
      const first = render(withProvider(star));
      const second = render(withProvider(star));
      expect(sheets()).toHaveLength(1);
      first.unmount();
      expect(sheets()).toHaveLength(1);
      second.unmount();
      expect(document.body.innerHTML).toBe(before);
    }
  });

  it("are held in the document each piece is in", () => {
    const main = otherDocument();
    const panel = render(withProvider(star));
    main.show(withProvider(star));
    expect([sheets().length, sheets(main.doc).length]).toEqual([1, 1]);
    expect(targetOf(drawings(main.container)[0])?.ownerDocument).toBe(main.doc);
    panel.unmount();
    expect([sheets().length, sheets(main.doc).length]).toEqual([0, 1]);
    main.close();
    expect(sheets(main.doc)).toHaveLength(0);
  });

  it("never meet those of another text with the same ids", () => {
    const other = read(svg(symbol('<circle r="3" fill="#0f0"/>')));
    const { container } = render(
      withProvider(
        <>
          {star}
          <ShOrnament symbols={other} name="star" corner="top-left" />
        </>,
      ),
    );
    const [mine, theirs] = Array.from(drawings(container), targetOf);
    expect(mine?.querySelector("path")).not.toBeNull();
    expect(theirs?.querySelector("circle")?.getAttribute("fill")).toBe("#0f0");
  });

  it("keep their references among themselves, and their colors", () => {
    render(withProvider(star));
    const [sheet] = sheets();
    const filled = sheet.querySelector("path") as Element;
    const fill = /^url\(#(.+)\)$/.exec(filled.getAttribute("fill") ?? "")?.[1] as string;
    expect(document.getElementById(fill)?.localName).toBe("linearGradient");
    for (const use of sheet.querySelectorAll("use")) {
      const href = use.getAttribute("href") ?? use.getAttribute("xlink:href") ?? "";
      expect(document.getElementById(href.slice(1))?.localName).toBe("g");
    }
    expect(sheet.querySelector("circle")?.getAttribute("fill")).toBe("#fff");
    const ids = Array.from(sheet.querySelectorAll("[id]"), (el) => el.id);
    expect(ids.every((id) => id.startsWith(sheet.id))).toBe(true);
  });

  it("keep a link of another prefix inside the text", () => {
    const inside = '<g id="dot"/><use xmlns:k="http://www.w3.org/1999/xlink" k:href="#dot"/>';
    const from = read(svg(symbol(inside)));
    render(withProvider(<ShOrnament symbols={from} name="star" corner="top-left" />));
    const link = sheets()[0].querySelector("use")?.getAttribute("k:href") as string;
    expect(document.getElementById(link.slice(1))?.localName).toBe("g");
  });

  it("change with the text a piece is given", () => {
    const other = read(svg(symbol("<circle r='1'/>")));
    const drawn = (from: ShSymbols) =>
      withProvider(<ShOrnament symbols={from} name="star" corner="top-left" />);
    const { container, rerender } = render(drawn(symbols));
    rerender(drawn(other));
    expect(sheets()).toHaveLength(1);
    expect(targetOf(drawings(container)[0])?.querySelector("circle")).not.toBeNull();
  });

  it("leave the pointer to what is under them", () => {
    let pressed = 0;
    const { container } = render(
      withProvider(
        <div style={{ position: "relative" }}>
          <button type="button" onClick={() => pressed++} />
          {star}
        </div>,
      ),
    );
    click(container.querySelector("button"));
    act(() => container.querySelector("button")?.focus());
    expect(pressed).toBe(1);
    expect(document.activeElement).toBe(container.querySelector("button"));
  });
});
