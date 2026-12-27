import { createElement, useContext } from "react";
import type {
  ComponentType,
  FocusEvent,
  HTMLAttributes,
  KeyboardEvent,
  ReactNode,
  Ref,
} from "react";
import type { ButtonCodesPort, HostUiPort } from "../host-port";
import { HeldPiece, callerContent, useMember, useSh } from "../provider";
import { cx } from "../kernel";
import { KEY_BUTTONS, absorb, hostPressProps, keyPress, pressOf } from "./press";
import type { GamepadEventLike, ShHints, ShPressButton, ShPressProps } from "./press";

/** A D-pad or arrow direction. */
export type ShDirection = "up" | "down" | "left" | "right";

/**
 * Props of {@link ShFocusable}: the element's own attributes plus the gamepad buttons it answers.
 */
export interface ShFocusableProps
  extends Omit<HTMLAttributes<HTMLElement>, "onClick" | "onKeyDown" | "children">,
    ShPressProps {
  /** Element used by the fallback (the host focus target always renders a div). */
  as?: "div" | "button" | "span" | "li";
  /** Content of the focus stop. */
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
  /** Footer hint for Y. */
  optionsLabel?: string;
  /** Footer hint for the menu button (≡). */
  menuLabel?: string;
  /** Footer texts for the buttons without a prop of their own (L1, R1, the triggers, View...). */
  hints?: ShHints;
  /** D-pad or arrow keys; return true when handled (stops focus movement). */
  onDirection?: (dir: ShDirection) => boolean;
  /** L1 (-1) or R1 (+1); return true when handled. */
  onBumper?: (dir: -1 | 1) => boolean;
  /** Group children for D-pad navigation; `grid` moves between them by where they sit. */
  flow?: "horizontal" | "vertical" | "grid";
  /**
   * Vertical directions in which a move past the first or last stop inside stays where it is, so
   * focus does not leave the group and the client does not scroll what lies behind it.
   */
  holdEdges?: ReadonlyArray<"up" | "down">;
  /** Focusable even without an action (read-only rows). */
  focusable?: boolean;
  /** Focusable but inert; announced as disabled. */
  disabled?: boolean;
  /** Highlight this container while a child holds focus. */
  focusWithin?: boolean;
  /** Receives the DOM element, to move focus to it or measure it. */
  elementRef?: Ref<HTMLElement>;
  /**
   * The stop took (true) or lost (false) the focus: through the host, the client's own gamepad
   * focus, which also follows a move the client's navigation makes; in the fallback, the element's.
   */
  onFocusChange?: (focused: boolean) => void;
}

const noop = () => undefined;

// The client's focus target lays children out by its own words; any other value leaves the layout
// to the element's style, where only a flex row reads as a row.
const CLIENT_FLOW = { horizontal: "row", vertical: "column", grid: "grid" } as const;

// Steam's navigation skips a focus target without onActivate: a stop with no action gets a no-op.
function activationOf(p: ShFocusableProps): ((evt?: unknown) => void) | undefined {
  if (p.onActivate && !p.disabled) return p.onActivate;
  return p.focusable || p.onActivate ? noop : undefined;
}

const DIRECTIONS: Partial<Record<ShPressButton, ShDirection>> = {
  DIR_UP: "up",
  DIR_DOWN: "down",
  DIR_LEFT: "left",
  DIR_RIGHT: "right",
};
const BUMPERS: Partial<Record<ShPressButton, -1 | 1>> = { BUMPER_LEFT: -1, BUMPER_RIGHT: 1 };

function gamepadHandlers(p: ShFocusableProps, ui: HostUiPort): Record<string, unknown> {
  const gb = (ui.focus?.buttonCodes ?? {}) as ButtonCodesPort;
  const out: Record<string, unknown> = {};
  const { onDirection, onBumper, onPress } = p;
  if (onDirection) {
    out.onGamepadDirection = (evt: GamepadEventLike) => {
      const dir = DIRECTIONS[pressOf(evt, gb).button];
      const handled = dir !== undefined && !p.disabled && onDirection(dir);
      // Whether Steam reads the return value or the stopped event is unconfirmed: do both.
      if (handled) absorb(evt);
      return handled;
    };
  }
  if (onBumper || onPress) {
    out.onButtonDown = (evt: GamepadEventLike) => {
      const press = pressOf(evt, gb);
      const dir = onBumper ? BUMPERS[press.button] : undefined;
      const handled = (dir !== undefined && onBumper?.(dir)) || (onPress?.(press) ?? false);
      if (handled) absorb(evt);
      return handled;
    };
  }
  return { ...out, ...hostPressProps(p, gb, p.hints) };
}

// The client asks a group for these when a move would leave it; true keeps the focus inside.
const EDGE_MOVES = { up: "onMoveUp", down: "onMoveDown" } as const;
const held = () => true;

const edgeMoves = (edges: ReadonlyArray<"up" | "down"> = []) =>
  Object.fromEntries(edges.map((dir) => [EDGE_MOVES[dir], held]));

// Our name for each button and its legend, and the client's.
const CLIENT_NAMES = [
  ["onSecondary", "onSecondaryButton"],
  ["onOptions", "onOptionsButton"],
  ["onCancel", "onCancelButton"],
  ["secondaryLabel", "onSecondaryActionDescription"],
  ["optionsLabel", "onOptionsActionDescription"],
  ["menuLabel", "onMenuActionDescription"],
] as const;

function hostOnlyProps(p: ShFocusableProps): Record<string, unknown> {
  const out: Record<string, unknown> = { focusClassName: "sh-focus", ...edgeMoves(p.holdEdges) };
  if (p.focusWithin) out.focusWithinClassName = "sh-focus-within";
  if (p.flow) out["flow-children"] = CLIENT_FLOW[p.flow];
  for (const [ours, client] of CLIENT_NAMES) if (p[ours]) out[client] = p[ours];
  const { onFocusChange } = p;
  if (onFocusChange) {
    out.onGamepadFocus = () => onFocusChange(true);
    out.onGamepadBlur = () => onFocusChange(false);
  }
  return out;
}

function handleDirectionKey(p: ShFocusableProps, e: KeyboardEvent<HTMLElement>): boolean {
  const dir = DIRECTIONS[KEY_BUTTONS[e.key]];
  if (!dir || !p.onDirection || p.disabled || !p.onDirection(dir)) return false;
  e.preventDefault();
  return true;
}

// Keys pressed inside a nested control belong to that control, but for the Escape that none of a
// dialog's controls took, which cancels the dialog.
const isOwnKey = (p: ShFocusableProps, e: KeyboardEvent<HTMLElement>) =>
  e.target === e.currentTarget || (p.role === "dialog" && e.key === "Escape");

function keyHandler(
  p: ShFocusableProps,
  activate: ((evt?: unknown) => void) | undefined,
  nativeButton: boolean,
) {
  return (e: KeyboardEvent<HTMLElement>) => {
    if (!isOwnKey(p, e)) return;
    if (p.onPress) {
      keyPress(p.onPress, e);
      return;
    }
    if (handleDirectionKey(p, e)) return;
    if (e.key === "Escape" && p.onCancel) {
      e.stopPropagation();
      p.onCancel();
      return;
    }
    if (!nativeButton && activate && (e.key === "Enter" || e.key === " ")) {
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
    hints: _h,
    onDirection: _d,
    onBumper: _b,
    flow: _f,
    holdEdges: _he,
    focusable: _fo,
    disabled: _di,
    focusWithin: _fw,
    elementRef: _r,
    onFocusChange: _fc,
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
 * hints), else a plain element reached by Tab, activated by click, Enter or Space. A focus target
 * that throws gives its place to the plain element, which draws the content anew.
 */
export function ShFocusable(p: ShFocusableProps) {
  const { ui } = useSh();
  const held = useContext(HeldPiece);
  const stop = held ? { ...p, "data-sh-held": held } : p;
  const activate = activationOf(p);
  const FocusTarget = ui.focus?.FocusTarget as ComponentType<Record<string, unknown>> | undefined;
  return useMember(
    ui,
    "focus.FocusTarget",
    FocusTarget && renderHost(stop, ui, FocusTarget, activate),
    () => renderFallback(stop, activate),
  );
}

function baseProps(p: ShFocusableProps) {
  const rest = stripOwnProps(p);
  return {
    ...rest,
    // Ring and pointer cursor only on what acts; a read-only stop keeps its own class's look.
    className: cx(p.onActivate && "sh-focusable", rest.className),
    ref: p.elementRef,
    "aria-disabled": p.disabled || undefined,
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
    // The stylesheet shows the focus of a stop with this mark by the gamepad focus alone.
    "data-sh-target": "",
    ...hostOnlyProps(p),
    ...gamepadHandlers(p, ui),
  };
  if (activate) props.onActivate = activate;
  return createElement(FocusTarget, props, callerContent(p.children));
}

// The fallback hears its own element's focus, next to the caller's own focus handlers.
function domFocusChange(p: ShFocusableProps) {
  const { onFocusChange, onFocus, onBlur } = p;
  if (!onFocusChange) return {};
  return {
    onFocus: (e: FocusEvent<HTMLElement>) => {
      onFocus?.(e);
      onFocusChange(true);
    },
    onBlur: (e: FocusEvent<HTMLElement>) => {
      onBlur?.(e);
      onFocusChange(false);
    },
  };
}

function renderFallback(p: ShFocusableProps, activate?: (evt?: unknown) => void) {
  const base = baseProps(p);
  const tag = p.as ?? "div";
  const nativeButton = tag === "button";
  const tabbable = !nativeButton && (activate || p.focusable);
  return createElement(
    tag,
    {
      ...base,
      type: nativeButton ? "button" : undefined,
      role: fallbackRole(p, Boolean(activate), nativeButton),
      tabIndex: base.tabIndex ?? (tabbable ? 0 : undefined),
      onClick: activate ? () => activate() : undefined,
      onKeyDown: keyHandler(p, activate, nativeButton),
      ...domFocusChange(p),
    },
    p.children,
  );
}
