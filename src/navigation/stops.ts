// The stops a piece's content can start on, in the client's tree and in the plain one.
const STOPS = "button, input, select, textarea, a[href], [tabindex]:not([tabindex='-1'])";

export const firstStop = (root: HTMLElement | null) =>
  root?.querySelector<HTMLElement>(STOPS) ?? null;

// An element of the document that holds focus, so the body after a blur tells nothing.
export const heldFocus = (doc: Document): Element | null =>
  doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : null;
