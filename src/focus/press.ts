import type { KeyboardEvent } from "react";
import type { ButtonCodesPort } from "../host-port";

/** A button by the button codes' name for it; `OTHER` is any button the press does not name. */
export type ShPressButton =
  | "OK"
  | "CANCEL"
  | "SECONDARY"
  | "OPTIONS"
  | "DIR_UP"
  | "DIR_DOWN"
  | "DIR_LEFT"
  | "DIR_RIGHT"
  | "BUMPER_LEFT"
  | "BUMPER_RIGHT"
  | "TRIGGER_LEFT"
  | "TRIGGER_RIGHT"
  | "SELECT"
  | "START"
  | "OTHER";

/** Footer texts for the buttons without a text prop of their own on the focus wrapper. */
export type ShHints = Partial<
  Record<
    | "DIR_LEFT"
    | "DIR_RIGHT"
    | "BUMPER_LEFT"
    | "BUMPER_RIGHT"
    | "TRIGGER_LEFT"
    | "TRIGGER_RIGHT"
    | "SELECT",
    string
  >
>;

/** One press: the button, whether the client flagged it as a repeat, and the delivered event. */
export interface ShPress {
  /** Which control was pressed, by its name in {@link ButtonCodesPort}. */
  readonly button: ShPressButton;
  /** True when the client flagged the press as a repeat of a held control. */
  readonly repeat: boolean;
  /** The client's own event object, as delivered. */
  readonly event: unknown;
}

export interface ShPressProps {
  /**
   * Every press through the host; Enter, Space (A), Escape (B) and the arrows in the fallback,
   * where it then takes those keys alone. Return true when handled, which consumes the press.
   */
  onPress?: (press: ShPress) => boolean;
  /** Every release through the host; the fallback reads no releases. */
  onRelease?: (press: ShPress) => void;
  /** The host's A callback (not taps or clicks, which reach `onActivate`). */
  onOk?: (press: ShPress) => void;
  /** Footer text for A. */
  okLabel?: string;
  /** Footer text for B. */
  cancelLabel?: string;
  /** Footer text for up on the D-pad. */
  upLabel?: string;
  /** Footer text for down on the D-pad. */
  downLabel?: string;
}

type Stoppable = {
  preventDefault?: () => void;
  stopPropagation?: () => void;
  stopImmediatePropagation?: () => void;
};
export type GamepadEventLike = Stoppable & {
  detail?: { button?: number; is_repeat?: boolean; event?: Stoppable };
};

const NAMED_BUTTONS = [
  "OK",
  "CANCEL",
  "SECONDARY",
  "OPTIONS",
  "DIR_UP",
  "DIR_DOWN",
  "DIR_LEFT",
  "DIR_RIGHT",
  "BUMPER_LEFT",
  "BUMPER_RIGHT",
  "TRIGGER_LEFT",
  "TRIGGER_RIGHT",
  "SELECT",
  "START",
] as const satisfies readonly (keyof ButtonCodesPort & ShPressButton)[];

export const KEY_BUTTONS: Record<string, ShPressButton> = {
  Enter: "OK",
  " ": "OK",
  Escape: "CANCEL",
  ArrowUp: "DIR_UP",
  ArrowDown: "DIR_DOWN",
  ArrowLeft: "DIR_LEFT",
  ArrowRight: "DIR_RIGHT",
};

function call(target: Stoppable | undefined, method: keyof Stoppable): void {
  try {
    target?.[method]?.();
  } catch {
    // A host event may refuse the call.
  }
}

// Keeps Steam's navigation and the host from acting on a press too: the press and the event
// under it get their default prevented and their propagation stopped.
export function absorb(evt: GamepadEventLike | undefined): void {
  for (const target of [evt, evt?.detail?.event]) {
    call(target, "preventDefault");
    call(target, "stopPropagation");
    call(target, "stopImmediatePropagation");
  }
}

export function pressOf(
  evt: GamepadEventLike | undefined,
  gb: ButtonCodesPort,
  named?: ShPressButton,
): ShPress {
  const code = evt?.detail?.button;
  const button =
    named ?? (code === undefined ? undefined : NAMED_BUTTONS.find((k) => gb[k] === code));
  return { button: button ?? "OTHER", repeat: Boolean(evt?.detail?.is_repeat), event: evt };
}

export function hostPressProps(
  p: ShPressProps,
  gb: ButtonCodesPort,
  hints: ShHints = {},
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const { onOk, onRelease } = p;
  if (onOk) out.onOKButton = (evt: GamepadEventLike) => onOk(pressOf(evt, gb, "OK"));
  if (onRelease) out.onButtonUp = (evt: GamepadEventLike) => onRelease(pressOf(evt, gb));
  if (p.okLabel) out.onOKActionDescription = p.okLabel;
  if (p.cancelLabel) out.onCancelActionDescription = p.cancelLabel;
  const texts: Record<string, string | undefined> = {
    ...hints,
    DIR_UP: p.upLabel,
    DIR_DOWN: p.downLabel,
  };
  let map: Record<number, string> | undefined;
  for (const button in texts) {
    const text = texts[button];
    const code = gb[button as keyof ButtonCodesPort];
    if (text && code !== undefined) (map ??= {})[code] = text;
  }
  if (map) out.actionDescriptionMap = map;
  return out;
}

/** A press handler that runs `run` for `button` alone and consumes that press. */
export const takePress =
  (button: ShPressButton, run: () => void) =>
  (press: ShPress): boolean => {
    if (press.button !== button) return false;
    run();
    return true;
  };

// Hands a fallback key to `onPress`; a handled key is consumed.
export function keyPress(onPress: (press: ShPress) => boolean, e: KeyboardEvent<HTMLElement>) {
  const button = KEY_BUTTONS[e.key];
  if (!button || !onPress({ button, repeat: e.repeat, event: e })) return;
  e.preventDefault();
  e.stopPropagation();
}
