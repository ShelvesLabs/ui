import { useCallback, useId, useRef, useState, useSyncExternalStore } from "react";
import type { ChangeEvent, KeyboardEvent, ReactElement, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShField, ShRow, ShSliderRow, ShToggleRow, ValueBox, useTextFocus } from "../controls";
import { useShChoice } from "../choice";
import { ShNote } from "../feedback";
import type { ShChoicePresentation } from "../choice";
import { InlineChoiceRow } from "../choice/dropdown";
import { sitsInline } from "../choice/presentation";
import type { ShSettingValue, ShSettingsPort } from "../host-port";
import { pickLocalizedText } from "./text";
import type { ShDeclaredField } from "./types";

/** Props of {@link ShDeclaredSetting}. */
export interface ShDeclaredSettingProps {
  /** The declared field, as the manifest gives it. */
  field: ShDeclaredField;
  /** Where the value is read, observed and written: the host's settings member fits as it is. */
  port: ShSettingsPort;
  /** The caller's language tag, to pick the plugin's text (default `en-US`). */
  locale?: string;
  /** Draws the field disabled. */
  disabled?: boolean;
  /** Draws the field disabled, keeping its value, with this line beside it saying why: the state
   *  a plugin gives the field through the host's `settings.setFieldState`. */
  disabledReason?: string;
  /** Where a `select` field offers its choices, over what the field says. */
  presentation?: ShChoicePresentation;
  /** The port refused a write: the field id and the port's reason. */
  onRefused?: (id: string, reason: string) => void;
}

// A host looks for this marker to find the fields a plugin draws itself.
const MARKER = "data-sh-setting";

const isOfType = (type: string, value: unknown): value is ShSettingValue => {
  if (type === "toggle") return typeof value === "boolean";
  if (type === "slider" || type === "number") return typeof value === "number";
  if (type === "text") return typeof value === "string";
  return ["boolean", "number", "string"].includes(typeof value);
};

// The stored value when it has the field's type, else the default; redrawn when it changes.
function useShownValue(port: ShSettingsPort, field: ShDeclaredField): ShSettingValue {
  const subscribe = useCallback((changed: () => void) => port.subscribe(() => changed()), [port]);
  const read = () => {
    const stored = port.get()[field.id];
    return isOfType(field.type, stored) ? stored : field.default;
  };
  return useSyncExternalStore(subscribe, read, read);
}

interface FieldParts {
  readonly p: ShDeclaredSettingProps;
  readonly value: ShSettingValue;
  readonly label: string;
  readonly description: ReactNode;
  write(value: ShSettingValue): void;
}

function ToggleControl({ p, value, label, description, write }: FieldParts) {
  return (
    <ShToggleRow
      label={label}
      description={description}
      checked={value === true}
      disabled={p.disabled}
      onChange={(next) => write(next)}
    />
  );
}

function SelectControl(parts: FieldParts) {
  const { p, value, label, description, write } = parts;
  const options = (p.field.options ?? []).map((o) => ({
    value: o.value,
    label: pickLocalizedText(o.label, p.locale),
  }));
  const labels = options.map((o) => o.label);
  if (!sitsInline(labels, p.presentation ?? p.field.presentation))
    return <MenuControl {...parts} />;
  return (
    <InlineChoiceRow
      label={label}
      description={description}
      options={options}
      value={value}
      menuTitle={label}
      disabled={p.disabled}
      onChange={write}
    />
  );
}

function MenuControl({ p, value, label, description, write }: FieldParts) {
  const declared = p.field.options ?? [];
  const options = declared.map((o, i) => ({
    value: String(i),
    label: pickLocalizedText(o.label, p.locale),
  }));
  const index = declared.findIndex((o) => o.value === value);
  const choice = useShChoice({
    options,
    value: String(index),
    menuTitle: label,
    onChange: (key) => {
      const option = declared[Number(key)];
      if (option) write(option.value);
    },
  });
  return (
    <>
      <ShRow
        label={label}
        description={description}
        control={<ValueBox>{index >= 0 ? options[index]?.label : String(value)}</ValueBox>}
        disabled={p.disabled}
        onActivate={choice.open}
        ariaHasPopup="listbox"
        ariaExpanded={choice.expanded}
      />
      {choice.list}
    </>
  );
}

function SliderControl({ p, value, label, description, write }: FieldParts) {
  return (
    <ShSliderRow
      label={label}
      description={description}
      value={Number(value)}
      min={p.field.min as number}
      max={p.field.max as number}
      step={p.field.step ?? 1}
      disabled={p.disabled}
      onChange={(next) => write(next)}
    />
  );
}

// The draft read as a number; an empty or unreadable draft gives a value that is not a number.
const toNumber = (draft: string) => (draft.trim() === "" ? Number.NaN : Number(draft));

function InputControl({ p, value, label, description, write }: FieldParts) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const number = p.field.type !== "text";
  const commit = () => {
    if (draft === null) return;
    setDraft(null);
    write(number ? toNumber(draft) : draft);
  };
  const shown = draft ?? String(value);
  const typed = { value: shown, onText: setDraft, onEnter: commit, onClose: commit };
  const stop = useTextFocus(input, typed);
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") commit();
    if (e.key === "Escape" && draft !== null) {
      e.stopPropagation();
      setDraft(null);
    }
  };
  return (
    <ShField label={label} description={description} htmlFor={id}>
      <ShFocusable
        className="sh-input"
        flow="horizontal"
        focusWithin
        disabled={p.disabled}
        {...stop}
      >
        <input
          ref={input}
          id={id}
          className="sh-input__field"
          type={number ? "number" : "text"}
          value={shown}
          disabled={p.disabled}
          maxLength={number ? undefined : p.field.maxLength}
          min={number ? p.field.min : undefined}
          max={number ? p.field.max : undefined}
          step={number ? (p.field.step ?? "any") : undefined}
          aria-describedby={description ? `${id}-desc` : undefined}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={commit}
        />
      </ShFocusable>
    </ShField>
  );
}

type Kind = "toggle" | "select" | "slider" | "input";

// How a field is drawn; a slider needs both bounds, else it is drawn as a number input.
function kindOf(field: ShDeclaredField): Kind | null {
  if (field.type === "toggle") return "toggle";
  if (field.type === "select") return "select";
  if (field.type === "slider" && field.min !== undefined && field.max !== undefined)
    return "slider";
  if (field.type === "slider" || field.type === "number" || field.type === "text") return "input";
  return null;
}

function FieldBody(parts: FieldParts & { readonly kind: Kind }): ReactElement {
  const { kind, ...rest } = parts;
  if (kind === "toggle") return <ToggleControl {...rest} />;
  if (kind === "select") return <SelectControl {...rest} />;
  if (kind === "slider") return <SliderControl {...rest} />;
  return <InputControl {...rest} />;
}

// The field's line under its name, and the reason it is disabled after it.
function descriptionOf(p: ShDeclaredSettingProps): ReactNode {
  const text = p.field.description ? pickLocalizedText(p.field.description, p.locale) : undefined;
  if (!p.disabledReason) return text;
  return (
    <>
      {text ? `${text} ` : null}
      <ShNote inline>{p.disabledReason}</ShNote>
    </>
  );
}

/**
 * One declared setting bound to the port: it shows the stored value (else the default), writes each
 * change through the port and carries `data-sh-setting="<field id>"`. A text or number draft is
 * written on Enter or when focus leaves; Escape drops it. A slider without both bounds is a number.
 * A field with a `disabledReason` is drawn disabled, its value kept, with the reason beside it.
 */
export function ShDeclaredSetting(props: ShDeclaredSettingProps) {
  const p = { ...props, disabled: props.disabled || Boolean(props.disabledReason) };
  const value = useShownValue(p.port, p.field);
  const kind = kindOf(p.field);
  if (!kind) return null;
  const write = (next: ShSettingValue) => {
    if (p.disabled) return;
    const result = p.port.set(p.field.id, next);
    if (result.status === "refused") p.onRefused?.(p.field.id, result.reason ?? "");
  };
  return (
    <div
      className={kind === "input" ? "sh-setting sh-setting--input" : "sh-setting"}
      {...{ [MARKER]: p.field.id }}
    >
      <FieldBody
        kind={kind}
        p={p}
        value={value}
        label={pickLocalizedText(p.field.label, p.locale)}
        description={descriptionOf(p)}
        write={write}
      />
    </div>
  );
}
