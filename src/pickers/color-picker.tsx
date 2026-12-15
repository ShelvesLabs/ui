import { useId, useState } from "react";
import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { ShFocusable, useShFocusAtMount } from "../focus";
import type { ShDirection } from "../focus";
import { useDialogClose } from "../provider";
import { ShRow, SteppedBox, ValueBox, snapToStep } from "../controls";
import { ShColorChoice } from "../choice";
import type { ShColor } from "../choice";
import { ShModal } from "../dialogs";
import { hexOf, hsvOf, readHex } from "./color";
import type { Hsv } from "./color";
import { DoneButtons, useOpening } from "./opening";

/** The texts of a color picker; the library has none of its own. */
export interface ShColorPickerTexts {
  /** Accessible names of the saturation and brightness area, the hue bar and the hex field. */
  area: string;
  /** Accessible name of the hue bar. */
  hue: string;
  /** Accessible name of the hex field. */
  hex: string;
  /** Accessible name of the swatches. */
  swatches?: string;
  /** Footer text of `SECONDARY`, which sets the original color back. */
  reset?: string;
}

/** Props of {@link ShColorPicker}. */
export interface ShColorPickerProps {
  /** A `#rrggbb` color; reported in lowercase. */
  value: string;
  /** Runs with the new `#rrggbb` color on every change. */
  onChange: (value: string) => void;
  /** The picker's accessible names and footer texts. */
  texts: ShColorPickerTexts;
  /** The color the choice started from, drawn beside the new one. */
  original?: string;
  /** The plugin's colors and its recent ones; the picker keeps none. */
  swatches?: ReadonlyArray<ShColor>;
  /** Percent of saturation and brightness, or degrees of hue, per press; 5 by default.
   *  @default 5 */
  step?: number;
  /** The area takes the focus once, when it mounts. */
  autoFocus?: boolean;
  /** B or Escape on the area and the hue bar. */
  onCancel?: () => void;
}

type Pointer = PointerEvent<HTMLElement>;

// Where the pointer is across the element, 0 to 1 each way; null for a move without a button.
function spot(e: Pointer): [number, number] | null {
  if (e.type === "pointermove" && e.buttons === 0) return null;
  const r = e.currentTarget.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return null;
  const part = (at: number, from: number, size: number) =>
    Math.min(1, Math.max(0, (at - from) / size));
  return [part(e.clientX, r.left, r.width), part(e.clientY, r.top, r.height)];
}

/** Saturation and brightness on an area, hue on a bar, the preview and the hex, and swatches. */
export function ShColorPicker(p: ShColorPickerProps) {
  const value = readHex(p.value) ?? "#000000";
  // The hue and saturation of black or gray live here, as long as the caller echoes the color.
  const [own, setOwn] = useState(() => hsvOf(value));
  const hsv = hexOf(own) === value ? own : hsvOf(value);
  const step = p.step ?? 5;
  const id = useId();
  const focusRef = useShFocusAtMount(p.autoFocus);
  const original = p.original === undefined ? undefined : readHex(p.original);

  const report = (next: Hsv) => {
    setOwn(next);
    const hex = hexOf(next);
    if (hex !== value) p.onChange(hex);
  };
  const move = (key: keyof Hsv, by: number) => {
    const next = snapToStep(hsv[key] + by, 0, key === "h" ? 360 : 100, step);
    if (next === hsv[key]) return false;
    report({ ...hsv, [key]: next });
    return true;
  };
  const onArea = (dir: ShDirection) =>
    dir === "left" || dir === "right"
      ? move("s", dir === "left" ? -step : step)
      : move("v", dir === "down" ? -step : step);
  const onHue = (dir: ShDirection) =>
    (dir === "left" || dir === "right") && move("h", dir === "left" ? -step : step);
  const onAreaPointer = (e: Pointer) => {
    const at = spot(e);
    if (at) report({ ...hsv, s: at[0] * 100, v: (1 - at[1]) * 100 });
  };
  const onHuePointer = (e: Pointer) => {
    const at = spot(e);
    if (at) report({ ...hsv, h: at[0] * 360 });
  };
  const reset = original && original !== value ? () => report(hsvOf(original)) : undefined;
  const stop = {
    focusable: true,
    onSecondary: reset,
    secondaryLabel: reset && p.texts.reset,
    onCancel: p.onCancel,
  };
  const style = {
    "--sh-hue": hexOf({ h: hsv.h, s: 100, v: 100 }),
    "--sh-color": value,
  } as CSSProperties;

  return (
    <ShFocusable className="sh-color-picker" flow="vertical" style={style}>
      <ShFocusable
        {...stop}
        className="sh-color-area"
        role="slider"
        aria-label={p.texts.area}
        aria-valuenow={Math.round(hsv.s)}
        aria-valuetext={value}
        elementRef={p.autoFocus ? focusRef : undefined}
        onDirection={onArea}
        onPointerDown={onAreaPointer}
        onPointerMove={onAreaPointer}
      >
        <span
          className="sh-color-area__cursor"
          style={{ left: `${hsv.s}%`, top: `${100 - hsv.v}%` }}
        />
      </ShFocusable>
      <ShFocusable
        {...stop}
        className="sh-hue"
        role="slider"
        aria-label={p.texts.hue}
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hsv.h)}
        aria-valuetext={`${Math.round(hsv.h)}°`}
        onDirection={onHue}
        onPointerDown={onHuePointer}
        onPointerMove={onHuePointer}
      >
        <span className="sh-hue__thumb" style={{ "--sh-at": hsv.h / 360 } as CSSProperties} />
      </ShFocusable>
      <div className="sh-color-line">
        <span className="sh-color-preview" aria-hidden="true">
          {original ? <span style={{ background: original }} /> : null}
          <span style={{ background: value }} />
        </span>
        <SteppedBox
          id={`${id}-hex`}
          text={value}
          step={() => false}
          commit={(typed) => {
            const hex = readHex(typed);
            if (hex) report(hsvOf(hex));
            return Boolean(hex);
          }}
          inputMode="text"
          ariaLabel={p.texts.hex}
        />
      </div>
      {p.swatches?.length ? (
        <ShColorChoice
          label={p.texts.swatches ?? p.texts.area}
          colors={p.swatches.map((c) => ({ ...c, value: readHex(c.value) ?? c.value }))}
          value={value}
          onChange={(c) => report(hsvOf(c))}
        />
      ) : null}
    </ShFocusable>
  );
}

/** Props of {@link ShColorRow}. */
export interface ShColorRowProps
  extends Pick<ShColorPickerProps, "value" | "onChange" | "swatches" | "step"> {
  /** The setting's name. */
  label: ReactNode;
  /** A line under the name. */
  description?: ReactNode;
  /** An icon at the row's start. */
  icon?: ReactNode;
  /** The dialog's title. */
  title: string;
  /** The picker's texts, plus the labels of the dialog's two buttons. */
  texts: ShColorPickerTexts & { done: string; cancel: string };
  /** Indent level of the row, in steps; none by default. */
  indent?: number;
  /** Dims the row and ignores activation. */
  disabled?: boolean;
}

type Choosing = Omit<ShColorRowProps, "label" | "description" | "icon" | "indent" | "disabled">;

// The picker on a draft of the color, which only done reports.
function ColorChoosing(p: Choosing & { close?: () => void; inPlace?: boolean }) {
  const close = useDialogClose(p.close);
  const [draft, setDraft] = useState(readHex(p.value) ?? p.value);
  const done = () => {
    if (draft !== readHex(p.value)) p.onChange(draft);
    close?.();
  };
  const picker = (
    <ShColorPicker
      value={draft}
      onChange={setDraft}
      original={p.value}
      swatches={p.swatches}
      step={p.step}
      texts={p.texts}
      autoFocus
      onCancel={p.inPlace ? close : undefined}
    />
  );
  const buttons = <DoneButtons texts={p.texts} onCancel={close} onDone={done} />;
  if (p.inPlace) {
    return (
      <>
        {picker}
        {buttons}
      </>
    );
  }
  return (
    <ShModal
      title={p.title}
      size="narrow"
      onConfirm={done}
      confirmHint={p.texts.done}
      actions={buttons}
    >
      {picker}
    </ShModal>
  );
}

/**
 * A row with the color at its end; activation opens the picker, and done reports the color.
 *
 * @example
 * <ShColorRow
 *   label="Accent"
 *   title="Accent color"
 *   value={accent}
 *   onChange={setAccent}
 *   texts={{ area: "Color", hue: "Hue", hex: "Hex", done: "Done", cancel: "Cancel" }}
 * />
 */
export function ShColorRow(p: ShColorRowProps) {
  const { label, description, icon, indent, disabled, ...choosing } = p;
  const opening = useOpening();
  const value = readHex(p.value) ?? p.value;
  return (
    <>
      <ShRow
        label={label}
        description={description}
        icon={icon}
        indent={indent}
        disabled={disabled}
        control={
          <ValueBox>
            <span className="sh-color-mark" style={{ background: value }} />
            {value}
          </ValueBox>
        }
        onActivate={() => opening.toggle(<ColorChoosing {...choosing} />)}
        ariaHasPopup="dialog"
        ariaExpanded={opening.open}
      />
      {opening.place(<ColorChoosing {...choosing} close={opening.close} inPlace />)}
    </>
  );
}
