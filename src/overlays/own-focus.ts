import { useEffect, useLayoutEffect, useRef } from "react";
import { focusElement } from "../focus";
import type { ShPress, ShPressButton } from "../focus";
import { useSh } from "../provider";

const MOVES: Partial<Record<ShPressButton, number>> = { DIR_UP: -1, DIR_DOWN: 1 };

// The client can take the focus back just after an overlay opens, so the overlay asks for it again
// a few times, until the user presses a button.
const AGAIN_MS = [80, 250, 500, 1000];

/** The stop above or below `id` in `order`, wrapping at the ends; undefined for other buttons. */
export function nextStop(
  order: readonly string[],
  id: string,
  button: ShPressButton,
): string | undefined {
  const by = MOVES[button];
  if (by === undefined || order.length === 0) return undefined;
  return order[(order.indexOf(id) + by + order.length) % order.length];
}

export interface OwnFocusOptions {
  /** The stops up and down go through, in order. */
  order: readonly string[];
  /** The stop that takes the focus as the overlay opens; the first one when absent or unknown. */
  opensOn?: string;
  /** Whether the button closes the overlay. */
  closes: (button: ShPressButton) => boolean;
  onClose: () => void;
  /** Each press, before anything else. */
  onPress?: () => void;
}

/**
 * Focus moved by the overlay itself, on a layer the client's navigation does not reach: up and down
 * go through `order`, the closing buttons close, and the focus starts on `opensOn`.
 */
export function useOwnFocus(o: OwnFocusOptions) {
  const { ui } = useSh();
  const stops = useRef(new Map<string, HTMLElement>());
  const pressed = useRef(false);
  const latest = useRef(o);
  useLayoutEffect(() => {
    latest.current = o;
  });
  const focus = (id: string | undefined) =>
    id !== undefined && focusElement(ui, stops.current.get(id));
  const opening = () => {
    const { order, opensOn } = latest.current;
    return opensOn !== undefined && stops.current.has(opensOn) ? opensOn : order[0];
  };
  useEffect(() => {
    focus(opening());
    const win = stops.current.values().next().value?.ownerDocument.defaultView;
    const again = AGAIN_MS.map((ms) =>
      win?.setTimeout(() => pressed.current || focus(opening()), ms),
    );
    return () => {
      for (const id of again) win?.clearTimeout(id);
    };
  }, []);
  const keep = (id: string) => (el: HTMLElement | null) => {
    if (el) stops.current.set(id, el);
    else stops.current.delete(id);
  };
  const move = (id: string, button: ShPress["button"]) => {
    const now = latest.current;
    if (!now.closes(button)) return focus(nextStop(now.order, id, button));
    now.onClose();
    return true;
  };
  // The client's navigation does not reach the layer, so A comes only as a press: `pick` takes it.
  const onPress = (id: string, pick?: () => void) => (press: ShPress) => {
    pressed.current = true;
    latest.current.onPress?.();
    if (!pick || press.button !== "OK") return move(id, press.button);
    pick();
    return true;
  };
  return { keep, onPress };
}
