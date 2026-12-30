// What a drawing is made of: shapes, and what fills and cuts them.
const SHAPES = new Set(
  (
    "symbol g defs path rect circle ellipse line polyline polygon use " +
    "linearGradient radialGradient stop pattern clipPath mask"
  ).split(" "),
);
const SVG = "http://www.w3.org/2000/svg";
const XMLNS = "http://www.w3.org/2000/xmlns/";

/** The symbols of one SVG text, as {@link readShSymbols} reads them. */
export interface ShSymbols {
  /** Unique to the text, so the symbols of two texts never meet in a document. */
  readonly key: string;
  /** Width over height of each symbol, by its id. */
  readonly ratios: ReadonlyMap<string, number>;
  /** The symbols, in no document yet. */
  readonly source: Element;
}

/** Whether an attribute is a link, under whatever prefix the text gives the namespace. */
export const isLink = (attribute: Attr) => attribute.localName === "href";

// A reference is only to another part of the same text. Quotes, escapes and colons have no use in a
// shape's attributes and could hide an address.
function safeValue(attribute: Attr): boolean {
  const { value } = attribute;
  if (isLink(attribute)) return value.startsWith("#");
  return !/["'\\:]|\/\/|url\((?!#)/i.test(value);
}

// A handler is code, and a style or a class would reach past the drawing.
const safeAttribute = (attribute: Attr) =>
  attribute.namespaceURI === XMLNS ||
  (!/^(on|style$|class$)/i.test(attribute.name) && safeValue(attribute));

const safeElement = (element: Element) =>
  element.namespaceURI === SVG &&
  SHAPES.has(element.localName) &&
  Array.from(element.attributes).every(safeAttribute);

const isSymbol = (element: Element) => element.localName === "symbol" && element.id !== "";

function onlySymbols(root: Element): boolean {
  const symbols = Array.from(root.children);
  return (
    root.localName === "svg" &&
    symbols.length > 0 &&
    symbols.every(isSymbol) &&
    Array.from(root.querySelectorAll("*")).every(safeElement)
  );
}

function ratioOf(symbol: Element): number {
  const [, , width, height] = (symbol.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
  return width > 0 && height > 0 ? width / height : 1;
}

// FNV-1a: short, and the same for the same text in every copy of the library.
function keyOf(text: string): string {
  let hash = 0x811c9dc5;
  for (let at = 0; at < text.length; at++)
    hash = Math.imul(hash ^ text.charCodeAt(at), 0x01000193) >>> 0;
  return `sh-symbols-${hash.toString(36)}-${text.length.toString(36)}`;
}

/**
 * Reads the symbols of an SVG text: a root that holds only `symbol` elements with an id, drawn with
 * shapes, gradients, patterns, clips and masks. Answers null, with nothing of the text kept, when
 * it holds anything else: a script, a style, a class, an image, a text, an event handler or a
 * reference to something outside it.
 *
 * @example
 * ```ts
 * const symbols = readShSymbols(await readFile("party.svg"));
 * if (!symbols) log.warn("party.svg is not a set of symbols");
 * ```
 */
export function readShSymbols(text: string): ShSymbols | null {
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  const source = doc.documentElement;
  if (doc.doctype || !onlySymbols(source)) return null;
  const ratios = new Map(Array.from(source.children, (el) => [el.id, ratioOf(el)] as const));
  return { key: keyOf(text), ratios, source };
}
