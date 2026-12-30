// Where a flyout goes: the part of the layer's space its panel of cards leaves, or the panel's own
// box where that part is too narrow.
import type { ShColumnArea, ShColumnSpace } from "../navigation/sidecar-column";

/**
 * The flyout's box beside a panel `panel` wide, `least` to `most` wide itself; `start` for a panel
 * at the start of the space. The widths are compared in whole pixels, so a fraction lost between
 * the interface's scale and the screen's does not send it over the cards.
 */
export function flyoutArea(
  space: ShColumnArea,
  panel: number,
  { least, most, start }: { least: number; most: number; start: boolean },
): ShColumnArea {
  const rest = space.width - panel;
  const over = Math.round(space.width) - Math.round(panel) < Math.round(least);
  const width = over ? panel : Math.min(rest, most);
  const beside = start ? panel : rest - width;
  const inPanel = start ? 0 : rest;
  return { ...space, grows: false, left: space.left + (over ? inPanel : beside), width };
}

/** Whether the cards of the layer keep to the start of its space. */
export const atStart = (cards: Element | null | undefined) =>
  Boolean(cards?.querySelector('[data-sh-edge="start"]'));

// The flyout carries its limits as its own least and most width, which the stylesheet resolves.
function areaNow(layer: ShColumnSpace, own: Element): ShColumnArea | null {
  const space = layer.area();
  const cards = own.parentElement;
  const panel = cards?.querySelector(".sh-card-panel");
  if (!space || !panel) return null;
  const { minWidth, maxWidth } = getComputedStyle(own);
  return flyoutArea(space, Number.parseFloat(getComputedStyle(panel).width), {
    least: Number.parseFloat(minWidth),
    most: Number.parseFloat(maxWidth),
    start: atStart(cards),
  });
}

const boxOf = (area: ShColumnArea | null) =>
  area && [area.left, area.top, area.width, area.height].join();

/** The space of a flyout in `layer`, followed as the layer and its panel change. */
export function flyoutSpace(layer: ShColumnSpace, own: Element): ShColumnSpace {
  let area: ShColumnArea | null = null;
  return {
    area: () => area,
    subscribe(listener) {
      const changed = () => {
        const next = areaNow(layer, own);
        if (boxOf(next) === boxOf(area)) return;
        area = next;
        listener();
      };
      // The panel's width follows the cards' type size as well as the space.
      const Sizes = own.ownerDocument.defaultView?.ResizeObserver;
      const sizes = Sizes && new Sizes(changed);
      const panel = own.parentElement?.querySelector(".sh-card-panel");
      if (panel) sizes?.observe(panel);
      const stop = layer.subscribe(changed);
      changed();
      return () => {
        sizes?.disconnect();
        stop();
      };
    },
  };
}
