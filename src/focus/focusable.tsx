import { createElement } from "react";
import type { ComponentType, HTMLAttributes, KeyboardEvent, ReactNode, Ref } from "react";
import type { ButtonCodesPort, HostUiPort } from "../host-port";
import { useSh } from "../provider";
import { cx } from "../kernel";
import { absorb, hostPress, hostPressProps, keyPress } from "./press";
import type { GamepadEventLike, ShPressProps } from "./press";

export type ShDirection = "up" | "down" | "left" | "right";

export interface ShFocusableProps
  extends Omit<HTMLAttributes<HTMLElement>, "onClick" | "onKeyDown" | "children">,
    ShPressProps {
  /** Element used by the fallback (the host focus target always renders a div). */
  as?: "div" | "button" | "span" | "li";
  children?: ReactNode;
  /** A (gamepad), click, Enter or Space; through the host it gets the client's event. */
  onActivate?: (evt?: unknown) => void;
  /** X button. */
  onSecondary?: () => void;
  /** Y / options button. */
  onOptions?: () => void;
  /** B button or Escape; through the host it gets the client's event. */
  onCancel?: (evt?: unknown) => void;
  /** Footer hints for X, Y and the menu button (≡), shown by the host. */
  secondaryLabel?: string;
  optionsLabel?: string;
  menuLabel?: string;
  /** D-pad or arrow keys; return true when handled (stops focus movement). */
  onDirection?: (dir: ShDirection) => boolean;
  /** L1 (-1) or R1 (+1); return true when handled. */
  onBumper?: (dir: -1 | 1) => boolean;
  /** Group children for D-pad navigation. */
  flow?: "horizontal" | "vertical";
  /** Focusable even without an action (read-only rows). */
  focusable?: boolean;
  /** Focusable but inert; announced as disabled. */
  disabled?: boolean;
  /** Highlight this container while a child holds focus. */
  focusWithin?: boolean;
  elementRef?: Ref<HTMLElement>;
}

const noop = () => undefined;

// The client's focus target lays children out by its own two words; any other value leaves the
// layout to the element's style, where only a flex row reads as a row.
const CLIENT_FLOW = { horizontal: "row", vertical: "column" } as const;

const KEY_DIRECTIONS: Record<string, ShDirection> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

// Steam's navigation skips a focus target without onActivate: a stop with no action gets a no-op.
function activationOf(p: ShFocusableProps): ((evt?: unknown) => void) | undefined {
  if (p.disabled) return p.focusable || p.onActivate ? noop : undefined;
  if (p.onActivate) return p.onActivate;
  return p.focusable ? noop : undefined;
}

function directionOf(button: number | undefined, gb: ButtonCodesPort): ShDirection | undefined {
  if (button === undefined) return undefined;
  if (button === gb.DIR_LEFT) return "left";
  if (button === gb.DIR_RIGHT) return "right";
  if (button === gb.DIR_UP) return "up";
  if (button === gb.DIR_DOWN) return "down";
  return undefined;
}

function bumperOf(button: number | undefined, gb: ButtonCodesPort): -1 | 1 | undefined {
  if (button === undefined) return undefined;
  if (button === gb.BUMPER_LEFT) return -1;
  if (button === gb.BUMPER_RIGHT) return 1;
  return undefined;
}

function gamepadHandlers(p: ShFocusableProps, ui: HostUiPort): Record<string, unknown> {
  const gb = (ui.focus?.buttonCodes ?? {}) as ButtonCodesPort;
  const out: Record<string, unknown> = {};
  const { onDirection, onBumper, onPress } = p;
  if (onDirection) {
    out.onGamepadDirection = (evt: GamepadEventLike) => {
      const dir = directionOf(evt?.detail?.button, gb);
      const handled = dir !== undefined && !p.disabled && onDirection(dir);
      // Whether Steam reads the return value or the stopped event is unconfirmed: do both.
      if (handled) absorb(evt);
      return handled;
    };
  }
  if (onBumper || onPress) {
    out.onButtonDown = (evt: GamepadEventLike) => {
      const dir = onBumper ? bumperOf(evt?.detail?.button, gb) : undefined;
      if (dir !== undefined && onBumper?.(dir)) {
        absorb(evt);
        return true;
      }
      return onPress ? hostPress(onPress, evt, gb) : false;
    };
  }
  return { ...out, ...hostPressProps(p, gb) };
}

function hostOnlyProps(p: ShFocusableProps): Record<string, unknown> {
  const out: Record<string, unknown> = { focusClassName: "sh-focus" };
  if (p.focusWithin) out.focusWithinClassName = "sh-focus-within";
  if (p.flow) out["flow-children"] = CLIENT_FLOW[p.flow];
  if (p.onSecondary) out.onSecondaryButton = p.onSecondary;
  if (p.onOptions) out.onOptionsButton = p.onOptions;
  if (p.onCancel) out.onCancelButton = p.onCancel;
  if (p.secondaryLabel) out.onSecondaryActionDescription = p.secondaryLabel;
  if (p.optionsLabel) out.onOptionsActionDescription = p.optionsLabel;
  if (p.menuLabel) out.onMenuActionDescription = p.menuLabel;
  return out;
}

function handleDirectionKey(p: ShFocusableProps, e: KeyboardEvent<HTMLElement>): boolean {
  const dir = KEY_DIRECTIONS[e.key];
  if (!dir || !p.onDirection || p.disabled || !p.onDirection(dir)) return false;
  e.preventDefault();
  return true;
}

function isActivationKey(key: string): boolean {
  return key === "Enter" || key === " ";
}

function keyHandler(
  p: ShFocusableProps,
  activate: ((evt?: unknown) => void) | undefined,
  nativeButton: boolean,
) {
  return (e: KeyboardEvent<HTMLElement>) => {
    // Keys pressed inside a nested control belong to that control.
    if (e.target !== e.currentTarget) return;
    if (p.onPress) {
      keyPress(p.onPress, e);
      return;
    }
    if (handleDirectionKey(p, e)) return;
    if (e.key === "Escape" && p.onCancel) {
      p.onCancel();
      return;
    }
    if (!nativeButton && activate && isActivationKey(e.key)) {
      e.preventDefault();
      activate();
    }
  };
}

function stripOwnProps(p: ShFocusableProps): HTMLAttributes<HTMLElement> {
  const {
    as: _as,
    children: _c,
    onActivate: _a,
    onSecondary: _s,
    onOptions: _o,
    onCancel: _x,
    secondaryLabel: _sl,
    optionsLabel: _ol,
    menuLabel: _ml,
    onDirection: _d,
    onBumper: _b,
    flow: _f,
    focusable: _fo,
    disabled: _di,
    focusWithin: _fw,
    elementRef: _r,
    onPress: _p,
    onRelease: _rl,
    onOk: _k,
    okLabel: _kl,
    cancelLabel: _cl,
    upLabel: _ul,
    downLabel: _dl,
    ...rest
  } = p;
  return rest;
}

function fallbackRole(
  p: ShFocusableProps,
  interactive: boolean,
  nativeButton: boolean,
): string | undefined {
  if (p.role) return p.role;
  if (interactive && !nativeButton && p.onActivate) return "button";
  if (p.flow) return "group";
  return undefined;
}

/**
 * A focus stop: the host's focus target when the provider has one (gamepad focus, A/B/X/Y, footer
 * hints), else a plain element reached by Tab, activated by click, Enter or Space.
 */
export function ShFocusable(p: ShFocusableProps) {
  const { ui } = useSh();
  const activate = activationOf(p);
  const FocusTarget = ui.focus?.FocusTarget as ComponentType<Record<string, unknown>> | undefined;
  return FocusTarget ? renderHost(p, ui, FocusTarget, activate) : renderFallback(p, activate);
}

function baseProps(p: ShFocusableProps) {
  const rest = stripOwnProps(p);
  return {
    ...rest,
    // Ring and pointer cursor only on what acts; a read-only stop keeps its own class's look.
    className: cx(p.onActivate && "sh-focusable", rest.className),
    ref: p.elementRef,
    "aria-disabled": p.disabled ? true : undefined,
  };
}

function renderHost(
  p: ShFocusableProps,
  ui: HostUiPort,
  FocusTarget: ComponentType<Record<string, unknown>>,
  activate?: (evt?: unknown) => void,
) {
  const props: Record<string, unknown> = {
    ...baseProps(p),
    ...hostOnlyProps(p),
    ...gamepadHandlers(p, ui),
  };
  if (activate) props.onActivate = activate;
  return createElement(FocusTarget, props, p.children);
}

function renderFallback(p: ShFocusableProps, activate?: (evt?: unknown) => void) {
  const base = baseProps(p);
  const tag = p.as ?? "div";
  const nativeButton = tag === "button";
  const interactive = Boolean(activate);
  const tabbable = !nativeButton && (interactive || p.focusable);
  return createElement(
    tag,
    {
      ...base,
      type: nativeButton ? "button" : undefined,
      role: fallbackRole(p, interactive, nativeButton),
      tabIndex: base.tabIndex ?? (tabbable ? 0 : undefined),
      onClick: activate ? () => activate() : undefined,
      onKeyDown: keyHandler(p, activate, nativeButton),
    },
    p.children,
  );
}
