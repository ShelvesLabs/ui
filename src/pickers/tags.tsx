import { useRef, useState } from "react";
import { ShFocusable } from "../focus";
import { ShIcon } from "../icons";
import { useDialogClose } from "../provider";
import { ShButton, ShButtonSet, ShChip, ShTickRow } from "../controls";
import type { ShChoiceOption } from "../choice";
import { ShModal } from "../dialogs";
import { useOpening } from "./opening";

/** The texts of a tag picker; the library has none of its own. */
export interface ShTagPickerTexts {
  /** Text of the button that opens the list of options. */
  add: string;
  /** The name of a chip's remove action ("Remove Racing"). */
  remove: (label: string) => string;
  /** Text of the button that closes the list. */
  done: string;
}

/** Props of {@link ShTagPicker}. */
export interface ShTagPickerProps<T = string> {
  /** Accessible name of the chips and title of the list. */
  label: string;
  /** The values that can be chosen, each with its label. */
  options: ReadonlyArray<ShChoiceOption<T>>;
  /** The chosen values, in the order they were added. */
  value: ReadonlyArray<T>;
  /** Runs with the whole list after each add or remove. */
  onChange: (value: T[]) => void;
  /** The picker's texts. */
  texts: ShTagPickerTexts;
  /** How many can be chosen at most. */
  max?: number;
}

const has = <T,>(list: ReadonlyArray<T>, value: T) => list.some((v) => Object.is(v, value));

// Every option as a tick row; each tick reports the list at once, and done closes.
function TagList<T>(p: ShTagPickerProps<T> & { close?: () => void; inPlace?: boolean }) {
  const close = useDialogClose(p.close);
  const [chosen, setChosen] = useState<T[]>(() => [...p.value]);
  const full = p.max !== undefined && chosen.length >= p.max;
  const tick = (value: T, on: boolean) => {
    const next = on ? [...chosen, value] : chosen.filter((v) => !Object.is(v, value));
    setChosen(next);
    p.onChange(next);
  };
  const rows = (
    <ShFocusable className="sh-tag-list" role="group" aria-label={p.label} flow="vertical">
      {p.options.map((o, at) => {
        const on = has(chosen, o.value);
        return (
          <ShTickRow
            key={at}
            label={o.label}
            icon={o.icon}
            description={o.description}
            checked={on}
            disabled={o.disabled || (full && !on)}
            onChange={(next) => tick(o.value, next)}
            autoFocus={at === 0}
          />
        );
      })}
    </ShFocusable>
  );
  const done = (
    <ShButtonSet fill>
      <ShButton shape="wide" variant="primary" onActivate={() => close?.()}>
        {p.texts.done}
      </ShButton>
    </ShButtonSet>
  );
  if (p.inPlace) {
    return (
      <>
        {rows}
        {done}
      </>
    );
  }
  return (
    <ShModal
      title={p.label}
      size="narrow"
      onConfirm={() => close?.()}
      confirmHint={p.texts.done}
      actions={done}
    >
      {rows}
    </ShModal>
  );
}

/**
 * The chosen items as removable chips, and an add chip that opens every option to tick.
 *
 * @example
 * <ShTagPicker
 *   label="Genres"
 *   options={[{ value: "racing", label: "Racing" }]}
 *   value={genres}
 *   onChange={setGenres}
 *   texts={{ add: "Add", remove: (l) => `Remove ${l}`, done: "Done" }}
 * />
 */
export function ShTagPicker<T>(p: ShTagPickerProps<T>) {
  const add = useRef<HTMLElement>(null);
  const opening = useOpening(add);
  const canAdd =
    p.options.some((o) => !has(p.value, o.value)) &&
    (p.max === undefined || p.value.length < p.max);
  return (
    <>
      <ShFocusable className="sh-tags" role="group" aria-label={p.label} flow="horizontal">
        {p.value.map((value) => {
          const at = p.options.findIndex((o) => Object.is(o.value, value));
          const o = p.options[at];
          return o ? (
            <ShChip
              key={at}
              label={o.label}
              icon={o.icon}
              onRemove={() => p.onChange(p.value.filter((v) => !Object.is(v, value)))}
              removeLabel={p.texts.remove(o.label)}
            />
          ) : null;
        })}
        {canAdd ? (
          <ShFocusable
            as="button"
            elementRef={add}
            className="sh-chip sh-tags__add"
            aria-haspopup="dialog"
            aria-expanded={opening.open}
            onActivate={() => opening.toggle(<TagList {...p} />)}
          >
            <ShIcon name="plus" />
            {p.texts.add}
          </ShFocusable>
        ) : null}
      </ShFocusable>
      {opening.place(<TagList {...p} close={opening.close} inPlace />)}
    </>
  );
}
