import { useContext } from "react";
import type { ReactNode } from "react";
import { useShActionMenu } from "../choice/action-menu";
import type { ShMenuAction } from "../choice/action-menu";
import { ShFocusable, closeOnCancel, hasFocusTarget } from "../focus";
import type { ShDirection } from "../focus";
import type { HostUiPort } from "../host-port";
import { cx } from "../kernel";
import { useSh } from "../provider";
import { ShScrollingText } from "../scrolling-text/scrolling-text";
import { LayerContext, PlaceContext } from "./place";
import type { CardPlace, LayerWay } from "./place";

/** Props of {@link ShLayerCard}. */
export interface ShLayerCardProps {
  /** The card's name, on one line that moves to show the rest while the card has the focus. */
  name: ReactNode;
  /** A small heading over the name. */
  title?: ReactNode;
  /** One more line under the name, which moves as the name does. */
  detail?: ReactNode;
  /** Art or an icon at the card's start. */
  media?: ReactNode;
  /** Accessible name when the name is not plain text. */
  label?: string;
  /** A on the card; without it the card only shows and is never a focus stop. */
  onActivate?: () => void;
  /** Names the card for a {@link ShLayerFlyout} opened from it, which marks it while open. */
  cardId?: string;
  /** What the options button offers for the card. */
  menu?: ReadonlyArray<ShMenuAction>;
  /** The menu's title; the label or the name by default. */
  menuTitle?: string;
  /** Footer hint for the options button. */
  optionsLabel?: string;
  /** Added to the card. */
  className?: string;
  /** Drawn inside the card under its body, glued to it at its width, such as a strip of
   *  achievements under the current game; give it without a focus stop of its own, since A on the
   *  card is the card's. */
  attached?: ReactNode;
}

const textOf = (p: ShLayerCardProps) => p.label ?? (typeof p.name === "string" ? p.name : "");

function Body(props: { p: ShLayerCardProps; place: CardPlace }) {
  const { p, place } = props;
  const titled = p.title != null && (!place.dense || place.featured);
  return (
    <span className="sh-layer-card__body">
      {p.media != null ? <span className="sh-layer-card__media">{p.media}</span> : null}
      <span className="sh-layer-card__text">
        {titled ? <span className="sh-layer-card__title">{p.title}</span> : null}
        <ShScrollingText className="sh-layer-card__name">{p.name}</ShScrollingText>
        {p.detail != null ? (
          <ShScrollingText className="sh-layer-card__detail">{p.detail}</ShScrollingText>
        ) : null}
      </span>
    </span>
  );
}

// A back direction leaves from a card on that edge; elsewhere the press moves among the cards.
function takesBack(way: LayerWay | null, place: CardPlace, dir: ShDirection): boolean {
  if (!way || !place.edges.has(dir) || !way.back.includes(dir)) return false;
  way.leave();
  return true;
}

// In a panel, the direction away from the Quick Access panel opens the card's column as A does.
function opensBeside(p: ShLayerCardProps, place: CardPlace, dir: ShDirection, opened?: boolean) {
  if (dir !== place.opens || p.cardId === undefined || opened) return false;
  p.onActivate?.();
  return true;
}

// Under a host B is taken on the card; without one, Escape reaches the layer, which goes back.
const cancelBack = (ui: HostUiPort, way: LayerWay | null) =>
  way && hasFocusTarget(ui) ? closeOnCancel(ui, way.leave) : {};

// Told only while something is open from the card.
const isOpened = (way: LayerWay | null, card?: string) =>
  card !== undefined && way?.opened === card ? true : undefined;

function StopCard(props: { p: ShLayerCardProps; place: CardPlace }) {
  const { p, place } = props;
  const { ui } = useSh();
  const way = useContext(LayerContext);
  const menu = useShActionMenu({ actions: p.menu ?? [], menuTitle: p.menuTitle ?? textOf(p) });
  return (
    <>
      <ShFocusable
        className={cx("sh-layer-card", p.className)}
        data-sh-featured={place.featured || undefined}
        aria-label={p.label}
        aria-expanded={isOpened(way, p.cardId)}
        focusable
        elementRef={menu.triggerRef}
        onActivate={p.onActivate}
        onOptions={p.menu ? () => menu.open() : undefined}
        optionsLabel={p.optionsLabel}
        onDirection={(dir) =>
          takesBack(way, place, dir) || opensBeside(p, place, dir, isOpened(way, p.cardId))
        }
        {...cancelBack(ui, way)}
        {...menu.triggerProps}
      >
        <Body p={p} place={place} />
        {p.attached != null ? <span className="sh-layer-card__attached">{p.attached}</span> : null}
      </ShFocusable>
      {menu.list}
    </>
  );
}

/**
 * A card of a {@link ShCardLayer}: a small title, a name and a detail on one line each, which move
 * to show the rest while the card has the focus, and media at its start. With `onActivate` it is a
 * focus stop whose options button opens `menu`, and a back direction or B on it goes back to where
 * the focus came from; without it the card only shows, and the pointer passes through it.
 * @example
 * <ShLayerCard
 *   title="Recent"
 *   name="Starlit Harbor"
 *   detail="Played most evenings"
 *   onActivate={open}
 * />
 */
export function ShLayerCard(p: ShLayerCardProps) {
  const place = useContext(PlaceContext);
  if (p.onActivate) return <StopCard p={p} place={place} />;
  return (
    <div
      className={cx("sh-layer-card", p.className)}
      data-sh-featured={place.featured || undefined}
      role="note"
      aria-label={p.label}
    >
      <Body p={p} place={place} />
      {p.attached != null ? <span className="sh-layer-card__attached">{p.attached}</span> : null}
    </div>
  );
}
