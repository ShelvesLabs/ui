import type { ShColumnArea, ShColumnSpace } from "./sidecar-column";

/**
 * The space of an element of the caller's, for a column or card layer that fills it: the
 * element's own size, followed while anything listens. The element holds the column's fixed box,
 * as one with `contain: layout` or a transform does; while it is out of its document there is no
 * space.
 * @example
 * const space = elementSpace(root);
 * <ShCardLayer space={space} label="Suggestions">{cards}</ShCardLayer>
 */
export function elementSpace(element: HTMLElement): ShColumnSpace {
  let area: ShColumnArea | null = null;
  let sizes: ResizeObserver | undefined;
  const listeners = new Set<() => void>();
  const read = () => {
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (!element.isConnected) area = null;
    else if (area?.width !== width || area.height !== height)
      area = { document: element.ownerDocument, left: 0, top: 0, width, height };
    return area;
  };
  const changed = () => {
    const before = area;
    if (read() !== before) for (const listener of listeners) listener();
  };
  return {
    area: read,
    subscribe(listener) {
      listeners.add(listener);
      read();
      const Sizes = element.ownerDocument.defaultView?.ResizeObserver;
      sizes ??= Sizes && new Sizes(changed);
      sizes?.observe(element);
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        sizes?.disconnect();
        sizes = undefined;
      };
    },
  };
}
