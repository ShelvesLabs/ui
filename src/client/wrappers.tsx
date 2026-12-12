import { createElement, useEffect, useRef } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { ShButton, ShSliderRow, ShToggleRow, useTextFocus } from "../controls";
import { ShSection } from "../feedback";
import { ShFocusable } from "../focus";
import type { HostUiPort } from "../host-port";
import { callerContent, useMember, useSh, useShIndent } from "../provider";
import type { ShContextValue } from "../provider";
import { memberOf, useClientMember } from "./member";

// The client's rows and buttons take their side inset from what holds them, so a lent one sits in
// the library's frame, which the stylesheet insets as the library's own row or button. A toggle
// row's frame says so, for the room the client's switch keeps at the row's end.
type FrameKind = "row" | "switch" | "button";

const FRAME_CLASS: Record<FrameKind, string> = {
  row: "sh-member-row",
  switch: "sh-member-row sh-member-row--switch",
  button: "sh-member-button",
};

function Frame(p: { kind: FrameKind; children: ReactNode }) {
  const level = useShIndent();
  return (
    <div
      className={FRAME_CLASS[p.kind]}
      data-sh-indent={p.kind !== "button" && level > 0 ? String(Math.min(level, 3)) : undefined}
    >
      {p.children}
    </div>
  );
}

// The client draws its rows, buttons and fields at one size, so in the compact density the
// library's own piece takes their place.
function sizedMember(ctx: ShContextValue, path: string) {
  return ctx.density === "compact" ? undefined : memberOf(ctx.ui, path);
}

// The members each port was told of, so the host hears of each once for the port's life.
const toldCompact = new WeakMap<HostUiPort, Set<string>>();

function tellCompact(ui: HostUiPort, path: string) {
  const told = toldCompact.get(ui) ?? new Set<string>();
  if (told.has(path)) return;
  toldCompact.set(ui, told.add(path));
  try {
    ui.reportFallback?.(path, "compact");
  } catch {
    // The piece is drawn, whatever the report does.
  }
}

// Tells the host, after the draw, that a compact root drew the library's piece for a member the
// port holds; the member stays good for the plugin's other roots.
function useCompactReport(ctx: ShContextValue, path: string) {
  const { ui } = ctx;
  const replaced = ctx.density === "compact" && memberOf(ui, path) !== undefined;
  useEffect(() => {
    if (replaced) tellCompact(ui, path);
  }, [ui, path, replaced]);
}

// The client's member at `path` in its frame. It repeats `useClientMember` rather than extend it,
// so the release notes view, which shares that hook, keeps within its size budget.
function useFramedMember(
  kind: FrameKind,
  path: string,
  props: Record<string, unknown>,
  fallback: ReactNode,
): ReactNode {
  const ctx = useSh();
  const { ui } = ctx;
  const member = sizedMember(ctx, path);
  useCompactReport(ctx, path);
  return useMember(
    ui,
    path,
    member && <Frame kind={kind}>{createElement(member, props)}</Frame>,
    () => fallback,
  );
}

export interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** A labeled on/off row: the client's own when the host lends it, else the library's. */
export function ToggleRow(p: ToggleRowProps) {
  return useFramedMember(
    "switch",
    "controls.ToggleRow",
    {
      label: p.label,
      description: p.description,
      checked: p.checked,
      disabled: p.disabled,
      onChange: p.onChange,
    },
    <ShToggleRow {...p} />,
  );
}

export interface SliderRowProps {
  label: string;
  description?: string;
  /** Drawn before the track. */
  icon?: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}

/** A labeled row with a slider over a range: the client's own when the host lends it, else the
 *  library's. */
export function SliderRow(p: SliderRowProps) {
  const step = p.step ?? 1;
  return useFramedMember(
    "row",
    "controls.SliderRow",
    {
      label: p.label,
      description: p.description,
      icon: p.icon && callerContent(p.icon),
      value: p.value,
      min: p.min,
      max: p.max,
      step,
      disabled: p.disabled,
      onChange: p.onChange,
    },
    <ShSliderRow {...p} step={step} />,
  );
}

export interface ActionButtonProps {
  onActivate: () => void;
  disabled?: boolean;
  children?: ReactNode;
}

/** A button that runs an action: the client's own when the host lends it, else the library's. */
export function ActionButton(p: ActionButtonProps) {
  return useFramedMember(
    "button",
    "controls.ActionButton",
    { onClick: () => p.onActivate(), disabled: p.disabled, children: callerContent(p.children) },
    <ShButton {...p} />,
  );
}

export interface TextInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

// The library's input box: a focus stop whose activation puts the caret in the input.
function InputBox(p: TextInputProps) {
  const input = useRef<HTMLInputElement>(null);
  const stop = useTextFocus(input);
  return (
    <ShFocusable className="sh-input" flow="horizontal" focusWithin {...stop}>
      <input
        ref={input}
        className="sh-input__field"
        type="text"
        value={p.value}
        placeholder={p.placeholder}
        onChange={(e: ChangeEvent<HTMLInputElement>) => p.onChange(e.target.value)}
      />
    </ShFocusable>
  );
}

/** A one-line text field: the client's own when the host lends it, else the library's. */
export function TextInput(p: TextInputProps) {
  const ctx = useSh();
  const { ui } = ctx;
  const field = sizedMember(ctx, "controls.TextInput");
  useCompactReport(ctx, "controls.TextInput");
  return useMember(
    ui,
    "controls.TextInput",
    // The client's field takes its look from the class it is given, and its place from the
    // library's box around it, which a section insets as the fallback's.
    field && (
      <div className="sh-input">
        {createElement(field, {
          value: p.value,
          placeholder: p.placeholder,
          className: "sh-input__field",
          onChange: (e: ChangeEvent<HTMLInputElement>) => p.onChange(e.target.value),
        })}
      </div>
    ),
    () => <InputBox {...p} />,
  );
}

export interface ControlGroupProps {
  title?: string;
  children?: ReactNode;
}

/** A titled group of rows: the client's own when the host lends it, else the library's section. */
export function ControlGroup(p: ControlGroupProps) {
  return useClientMember(
    "page.ControlGroup",
    { title: p.title, children: callerContent(p.children) },
    <ShSection title={p.title}>{p.children}</ShSection>,
  );
}
