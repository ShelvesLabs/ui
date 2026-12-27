import { act } from "react";
import { describe, expect, it } from "vitest";
import * as library from "../src";
import { ShPageShell, ShQamHeader } from "../src";
import * as entry from "../src/ornaments";
import { ShOrnament, ShOrnamentLine, readShSymbols } from "../src/ornaments";
import type { ShOrnamentCorner, ShSymbols } from "../src/ornaments";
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
    expect(Object.keys(entry).sort()).toEqual(["ShOrnament", "ShOrnamentLine", "readShSymbols"]);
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
