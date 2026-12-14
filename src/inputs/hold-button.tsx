import { useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from "react";
import { ShFocusable } from "../focus";
import type { ShPress } from "../focus";

/** Props of {@link ShHoldButton}. */
export interface ShHoldButtonProps {
  /** The button's label. */
  children: ReactNode;
  /** Runs once the button has been held for `holdMs`, once per hold. */
  onConfirm: () => void;
  /** How long the hold takes, in ms; a second by default. */
  holdMs?: number;
  /** Tone of the button; the plain secondary look by default. */
  variant?: "secondary" | "danger";
  /** Footer text for A ("Hold to delete"). */
  okLabel?: string;
  /** Dims the button and ignores the hold. */
  disabled?: boolean;
}

type Hold = "idle" | "held" | "done";

// The hold's one timer, in the window of the document the button is drawn in, cleared when the
// hold ends however it ends.
function useHold(p: ShHoldButtonProps, button: { current: HTMLElement | null }) {
  const [hold, setHold] = useState<Hold>("idle");
  const timer = useRef<() => void>(undefined);
  const release = () => {
    timer.current?.();
    timer.current = undefined;
    setHold("idle");
  };
  const start = () => {
    const win = button.current?.ownerDocument.defaultView;
    if (p.disabled || hold !== "idle" || !win) return;
    const id = win.setTimeout(() => {
      timer.current = undefined;
      setHold("done");
      p.onConfirm();
    }, p.holdMs ?? 1000);
    timer.current = () => win.clearTimeout(id);
    setHold("held");
  };
  useEffect(() => () => timer.current?.(), []);
  return { hold, start, release };
}

const isOk = (press: ShPress) => press.button === "OK";
const isActivationKey = (e: KeyboardEvent<HTMLElement>) => e.key === "Enter" || e.key === " ";

/** A button that acts only once it has been held, for what cannot be undone: a bar fills along it
 *
 * @example
 * <ShHoldButton variant="danger" onConfirm={removeAll} okLabel="Hold to delete">Delete all</ShHoldButton>
 *  while A, Enter, Space or a pointer holds it, and letting go early does nothing. */
export function ShHoldButton(p: ShHoldButtonProps) {
  const button = useRef<HTMLElement>(null);
  const { hold, start, release } = useHold(p, button);
  const onPress = (press: ShPress) => {
    if (isOk(press) && !press.repeat) start();
    return isOk(press);
  };
  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button === 0) start();
  };
  return (
    <ShFocusable
      className="sh-btn sh-hold"
      role="button"
      data-sh-variant={p.variant ?? "secondary"}
      data-sh-hold={hold === "idle" ? undefined : hold}
      style={{ "--sh-hold-ms": `${p.holdMs ?? 1000}ms` } as CSSProperties}
      focusable
      disabled={p.disabled}
      okLabel={p.okLabel}
      elementRef={button}
      onPress={onPress}
      onRelease={(press) => isOk(press) && release()}
      onKeyUp={(e) => isActivationKey(e) && release()}
      onPointerDown={onPointerDown}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
      onBlur={release}
    >
      <span className="sh-hold__label">{p.children}</span>
    </ShFocusable>
  );
}
