import { useContext, useLayoutEffect, useMemo, useState } from "react";
import type { FocusEvent, KeyboardEvent, ReactNode } from "react";
import { ShFocusable, focusElement, hasFocusTarget } from "../focus";
import type { HostUiPort } from "../host-port";
import { cx } from "../kernel";
import { ShSidecarColumn } from "../navigation/sidecar-column";
import { firstStop, heldFocus } from "../navigation/stops";
import { useSh } from "../provider";
import { atStart, flyoutSpace } from "./flyout-space";
import { LayerContext, firstCard } from "./place";
import type { LayerWay } from "./place";

/** Props of {@link ShLayerFlyout}. */
export interface ShLayerFlyoutProps {
  /** The `cardId` of the card it is open from; null closes it. */
  card: string | null;
  /** Accessible name of the flyout. */
  label: string;
  /** B, or the direction of the panel, inside it: the caller sets `card` to null. */
  onClose: () => void;
  /** What it shows, with at least one focus stop. */
  children?: ReactNode;
  /** Added to the flyout's root. */
  className?: string;
}

interface OpenProps {
  p: ShLayerFlyoutProps;
  layer: LayerWay;
  leaving: boolean;
  /** The flyout has gone from view and can leave the document. */
  onGone: () => void;
}

const NO_EXIT = [] as const;

// The stylesheet moves the flyout out; with nothing to move, as under reduced motion, it goes at
// once.
function afterMoving(flyout: Element, gone: () => void) {
  const root = flyout.querySelector(".sh-layer-flyout__root");
  const moves = root?.getAnimations?.() ?? [];
  if (moves.length === 0) {
    gone();
    return undefined;
  }
  let here = true;
  Promise.allSettled(moves.map((move) => move.finished)).then(() => here && gone());
  return () => {
    here = false;
  };
}

// The focus a closing flyout holds goes to its card, or to the first one if that card has gone.
function giveBack(flyout: Element, ui: HostUiPort) {
  if (!flyout.contains(heldFocus(flyout.ownerDocument))) return;
  const cards = flyout.parentElement;
  focusElement(ui, cards?.querySelector("[aria-expanded='true']") ?? firstCard(cards));
}

const TYPED = "input, textarea, select";

// What sits above the first stop, such as the game's art and name, comes back into view with it.
function showTop(e: FocusEvent<HTMLElement>) {
  const body = e.currentTarget;
  if (firstStop(body) === e.target) body.scrollTo?.({ top: 0 });
}

function OpenFlyout({ p, layer, leaving, onGone }: OpenProps) {
  const { ui } = useSh();
  const [own, setOwn] = useState<HTMLElement | null>(null);
  const space = useMemo(() => own && flyoutSpace(layer.space, own), [layer.space, own]);
  useLayoutEffect(() => {
    if (!own || !leaving) return undefined;
    giveBack(own, ui);
    return afterMoving(own, onGone);
  }, [leaving, own]);
  useLayoutEffect(() => {
    if (leaving) return undefined;
    layer.open(p.card);
    return () => layer.open(null);
  }, [leaving]);
  const onDirection = (dir: string) => {
    const leads = dir === (atStart(own?.parentElement) ? "left" : "right");
    if (leads) p.onClose();
    return leads;
  };
  // Without the client's navigation the arrows come here from any control inside, and Escape would
  // go on to the layer, which goes back from the cards.
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape") e.stopPropagation();
    if (e.defaultPrevented || hasFocusTarget(ui) || (e.target as Element).matches(TYPED)) return;
    onDirection(e.key.replace("Arrow", "").toLowerCase());
  };
  return (
    <div className="sh-layer-flyout" ref={setOwn} onKeyDown={onKeyDown}>
      {space ? (
        <ShSidecarColumn
          space={space}
          label={p.label}
          onClose={p.onClose}
          exits={NO_EXIT}
          focusIn={!leaving}
          className={cx(
            "sh-layer-flyout__root",
            leaving && "sh-layer-flyout__root--leaving",
            p.className,
          )}
        >
          <ShFocusable
            className="sh-layer-flyout__body"
            flow="vertical"
            onDirection={onDirection}
            onFocus={showTop}
          >
            {p.children}
          </ShFocusable>
        </ShSidecarColumn>
      ) : null}
    </div>
  );
}

/**
 * A narrow column a card of a `panel` opens, after the {@link ShCardArrangement} in its
 * {@link ShCardLayer}: as tall as the panel and beside it, away from the Quick Access panel, or
 * over it where the space leaves too little. The focus goes to its first stop as it opens. B and
 * the direction of the panel close it, and the focus goes back to the card. It stays mounted while
 * closed, so it can move out.
 * @example
 * <ShCardLayer space={space} label="Suggestions" back={["right"]}>
 *   <ShCardArrangement layout="panel">
 *     <ShLayerCard cardId="42" name="Low Orbit" onActivate={() => setOpen("42")} />
 *   </ShCardArrangement>
 *   <ShLayerFlyout card={open} label="Low Orbit" onClose={() => setOpen(null)}>
 *     {detail}
 *   </ShLayerFlyout>
 * </ShCardLayer>
 */
export function ShLayerFlyout(p: ShLayerFlyoutProps) {
  const layer = useContext(LayerContext);
  // What it showed last is drawn while it moves out.
  const [last, setLast] = useState<ShLayerFlyoutProps | null>(null);
  const leaving = p.card === null;
  if (!leaving && last !== p) setLast(p);
  const shown = leaving ? last : p;
  if (!layer || !shown) return null;
  return (
    <OpenFlyout
      key={shown.card}
      p={shown}
      layer={layer}
      leaving={leaving}
      onGone={() => setLast(null)}
    />
  );
}
