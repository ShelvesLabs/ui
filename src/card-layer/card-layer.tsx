import { useEffect, useRef, useState } from "react";
import type { FocusEvent, ReactNode } from "react";
import { focusElement } from "../focus";
import type { ShDirection } from "../focus";
import { cx } from "../kernel";
import { ShSidecarColumn } from "../navigation/sidecar-column";
import type { ShColumnSpace, ShSidecarColumnProps } from "../navigation/sidecar-column";
import { useSh } from "../provider";
import { LayerContext, firstCard } from "./place";

/**
 * The way into a {@link ShCardLayer}, shared between the code that sends the focus in, as from a
 * panel in another window, and the layer that holds the cards.
 */
export interface ShLayerEntry {
  /** Moves the focus to the first card; false while no card can take it. */
  enter(): boolean;
  /** Set by the layer while it is drawn: how its first card takes the focus, or null. */
  hold(take: (() => boolean) | null): void;
}

/**
 * A new way into a layer, for its `entry`.
 * @example
 * const cards = createShLayerEntry();
 * // in the panel, as the user moves toward the cards:
 * if (cards.enter()) handled();
 */
export function createShLayerEntry(): ShLayerEntry {
  let take: (() => boolean) | null = null;
  return {
    enter: () => take?.() ?? false,
    hold(next) {
      take = next;
    },
  };
}

/** Props of {@link ShCardLayer}. */
export interface ShCardLayerProps {
  /** The space to draw in, followed while the layer is mounted. */
  space: ShColumnSpace;
  /** Accessible name of the layer. */
  label: string;
  /**
   * The directions that lead back from a card on that edge of its arrangement, which depend on the
   * side the space is on: `["right"]` for cards on the left of the panel. None by default.
   */
  back?: ReadonlyArray<ShDirection>;
  /**
   * A back direction or B on a card; without it the focus goes back to where it was in the layer's
   * document before it came in.
   */
  onBack?: () => void;
  /** The way in, for the code that sends the focus to the cards. */
  entry?: ShLayerEntry;
  /**
   * Draws the layer in a container of the space's document, as ReactDOM's `createPortal` does, for
   * a space in another document; the client's navigation does not reach it there, so `entry` and
   * `onBack` carry the focus. Without it the layer draws in place.
   */
  portal?: ShSidecarColumnProps["portal"];
  /** Darkens the layer's space behind the cards, as the client darkens a game behind its own
   *  panels. */
  dim?: boolean;
  /** What the layer shows, usually a ShCardArrangement, and a ShLayerFlyout after a panel. */
  children?: ReactNode;
  /** Added to the layer's root. */
  className?: string;
}

const NO_EXIT: ReadonlyArray<ShDirection> = [];

interface CardsProps {
  entry?: ShLayerEntry;
  /** Called with where the focus was when it came in from outside the cards, or null. */
  cameFrom: (before: Element | null) => void;
  children?: ReactNode;
}

function Cards(p: CardsProps) {
  const { ui } = useSh();
  const own = useRef<HTMLDivElement>(null);
  const { entry } = p;
  useEffect(() => {
    if (!entry) return undefined;
    entry.hold(() => focusElement(ui, firstCard(own.current)));
    return () => entry.hold(null);
  }, [entry, ui]);
  // Focus that comes from outside the cards keeps where it was, in this document or none.
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const before = e.relatedTarget as Element | null;
    if (!before || !own.current?.contains(before)) p.cameFrom(before);
  };
  return (
    <div className="sh-card-layer__cards" ref={own} onFocus={onFocus}>
      {p.children}
    </div>
  );
}

/**
 * Cards in a space the caller gives, on either side of the Quick Access panel and in either
 * window, moved with the space while it changes. It is a {@link ShSidecarColumn} that takes no
 * focus as it opens and lets the pointer through: `entry` sends the focus to the first card, and a
 * `back` direction from a card on that edge, or B, takes it back. Any other way out returns it to
 * the card it left. Its sizes and colours are the `--sh-layer-*` tokens: a plugin whose look
 * changes on an element below its root sets them on that element, since a token that reads
 * another takes the value where it is set.
 * @example
 * <ShCardLayer space={space} label="Suggestions" back={["right"]} onBack={toPanel} entry={cards}>
 *   <ShCardArrangement layout="stack">{list}</ShCardArrangement>
 * </ShCardLayer>
 */
export function ShCardLayer(p: ShCardLayerProps) {
  const { ui } = useSh();
  const from = useRef<Element | null>(null);
  const [opened, open] = useState<string | null>(null);
  const leave = () => {
    if (p.onBack) p.onBack();
    else focusElement(ui, from.current);
  };
  return (
    <ShSidecarColumn
      space={p.space}
      label={p.label}
      onClose={leave}
      exits={NO_EXIT}
      focusIn={false}
      passPointer
      portal={p.portal}
      className={cx("sh-card-layer", p.dim && "sh-card-layer--dim", p.className)}
    >
      <LayerContext.Provider
        value={{ space: p.space, back: p.back ?? NO_EXIT, leave, opened, open }}
      >
        <Cards
          entry={p.entry}
          cameFrom={(before) => {
            from.current = before;
          }}
        >
          {p.children}
        </Cards>
      </LayerContext.Provider>
    </ShSidecarColumn>
  );
}
