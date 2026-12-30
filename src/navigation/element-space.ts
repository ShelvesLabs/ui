import type { ShColumnArea, ShColumnSpace } from "./sidecar-column";

// An element taller than the column in its flow has a height of its own.
const taller = (element: HTMLElement) =>
  (element.querySelector(".sh-sidecar-column")?.clientHeight ?? 0) < element.clientHeight;

function areaOf(element: HTMLElement, before: ShColumnArea | null): ShColumnArea {
  const { ownerDocument: document, clientWidth: width, clientHeight: height } = element;
  const grows = before?.grows ? !taller(element) : height === 0;
  return { document, left: 0, top: 0, width, height, grows };
}

/**
 * The space of an element of the caller's, for a column or card layer that fills it: the
 * element's own size, followed while anything listens. The element holds the column's fixed box,
 * as one with `contain: layout` or a transform does. One with no height of its own takes the
 * height of what the column shows, as a stack of cards has. While it is out of its document there
 * is no space.
 * @example
 * const space = elementSpace(root);
 * <ShCardLayer space={space} label="Suggestions">{cards}</ShCardLayer>
 */
export function elementSpace(element: HTMLElement): ShColumnSpace {
  let area: ShColumnArea | null = null;
  let sizes: ResizeObserver | undefined;
  const listeners = new Set<() => void>();
  const read = () => {
    const { clientWidth, clientHeight } = element;
    if (!element.isConnected) area = null;
    else if (area?.width !== clientWidth || area.height !== clientHeight)
      area = areaOf(element, area);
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
