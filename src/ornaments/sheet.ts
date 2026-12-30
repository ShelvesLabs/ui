import { isLink } from "./read";
import type { ShSymbols } from "./read";

const HOLDERS = "data-sh-symbols-holders";

/** The id a symbol has in a document. */
export const symbolId = (symbols: ShSymbols, name: string) => `${symbols.key}-${name}`;

// An id, or a reference to one, under the text's key; a color keeps its `#`.
function keyed(attribute: Attr, key: string): string {
  const { name, value } = attribute;
  if (name === "id") return `${key}-${value}`;
  if (isLink(attribute)) return `#${key}-${value.slice(1)}`;
  return value.replace(/url\(#/g, `url(#${key}-`);
}

function keyIds(element: Element, key: string) {
  for (const attribute of Array.from(element.attributes)) attribute.value = keyed(attribute, key);
}

// Out of the page's flow and with no box, but drawn: a hidden element's gradients paint nothing.
function insert(doc: Document, symbols: ShSymbols): Element {
  const sheet = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
  sheet.id = symbols.key;
  sheet.setAttribute("aria-hidden", "true");
  sheet.style.cssText = "position:fixed;width:0;height:0;pointer-events:none";
  for (const symbol of Array.from(symbols.source.children))
    sheet.append(doc.importNode(symbol, true));
  for (const element of Array.from(sheet.querySelectorAll("*"))) keyIds(element, symbols.key);
  doc.body.append(sheet);
  return sheet;
}

const holdersOf = (sheet: Element) => Number(sheet.getAttribute(HOLDERS) ?? 0);

/**
 * Holds the symbols in a document, once for all their holders, and returns the release; the last
 * one takes them out. The count is on the element, since each plugin has a copy of the library.
 */
export function holdSymbols(doc: Document, symbols: ShSymbols): () => void {
  const sheet = doc.getElementById(symbols.key) ?? insert(doc, symbols);
  sheet.setAttribute(HOLDERS, String(holdersOf(sheet) + 1));
  return () => {
    const left = holdersOf(sheet) - 1;
    if (left > 0) sheet.setAttribute(HOLDERS, String(left));
    else sheet.remove();
  };
}
