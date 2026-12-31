// The package version and a hash of its rules, defined by tsdown and Vitest.
declare const __SH_UI_STYLES_ID__: string;

const ATTR = "data-sh-styles";
// Holder count of an insertion made for plugin roots. It lives on the element because each plugin
// bundles its own copy of the library, and the copies must count together. An element without it
// was inserted for good and is never removed.
const HOLDERS = "data-sh-styles-holders";

// The default id keeps two versions of the library, or two builds of one version with other
// rules, on separate elements.
const STYLES_ID = __SH_UI_STYLES_ID__;

function find(doc: Document, css: string, id: string): HTMLStyleElement | undefined {
  for (const el of Array.from(doc.getElementsByTagName("style"))) {
    if (el.getAttribute(ATTR) === id && el.textContent === css) return el;
  }
  return undefined;
}

function insert(doc: Document, css: string, id: string): HTMLStyleElement {
  const el = doc.createElement("style");
  el.setAttribute(ATTR, id);
  el.textContent = css;
  (doc.head ?? doc.documentElement).appendChild(el);
  return el;
}

/**
 * Inserts `css` into `doc` once per id and text and returns the element; an element already in the
 * document is never changed or removed. The QAM and the main window are separate documents.
 */
export function ensureStyles(doc: Document, css: string, id = STYLES_ID): HTMLStyleElement {
  const existing = find(doc, css, id);
  if (existing) {
    existing.removeAttribute(HOLDERS);
    return existing;
  }
  return insert(doc, css, id);
}

// Like `ensureStyles`, but counted: returns the release; the last holder's removes the element.
export function holdStyles(doc: Document, css: string, id = STYLES_ID): () => void {
  const el = find(doc, css, id);
  if (el && !el.hasAttribute(HOLDERS)) return () => undefined;
  const held = el ?? insert(doc, css, id);
  held.setAttribute(HOLDERS, String(Number(held.getAttribute(HOLDERS) ?? 0) + 1));
  let released = false;
  return () => {
    if (released || !held.hasAttribute(HOLDERS)) return;
    released = true;
    const left = Number(held.getAttribute(HOLDERS)) - 1;
    if (left > 0) held.setAttribute(HOLDERS, String(left));
    else held.remove();
  };
}
