import { createElement, useId, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { useSh } from "../provider";
import type { ShContextValue } from "../provider";
import { ShIcon } from "../icons";
import { ShRow, ValueBox } from "../controls";
import type { ShRowProps } from "../controls";

export interface ShChoiceOption<T = string> {
  /** Any value; the current option is the one whose value is the same value (`Object.is`). */
  value: T;
  label: string;
  /** Drawn before the label in the library's own list; the client's menu shows the label alone. */
  icon?: ReactNode;
  /** Up to two lines under the label, in the library's own list only. */
  description?: string;
  disabled?: boolean;
}

export interface ShChoiceProps<T = string> {
  /** Usually more than 4 options; 2 to 4 belong in ShSegmented. */
  options: ReadonlyArray<ShChoiceOption<T>>;
  value: T;
  onChange: (value: T) => void;
  /** Title of the host context menu and accessible name of the inline list. */
  menuTitle: string;
  /** Shows the title at the top of the library's own list too. */
  showTitle?: boolean;
}

type AnyComponent = ComponentType<Record<string, unknown>>;

// Needs all three menu members; false when one is missing.
function openHostMenu<T>(ctx: ShContextValue, p: ShChoiceProps<T>): boolean {
  const { openMenu, ActionMenu, ActionMenuItem } = ctx.ui.choice ?? {};
  if (!openMenu || !ActionMenu || !ActionMenuItem) return false;
  const items = p.options.map((o, i) =>
    createElement(
      ActionMenuItem as AnyComponent,
      { key: i, disabled: o.disabled, onSelected: () => p.onChange(o.value) },
      o.label,
    ),
  );
  openMenu(createElement(ActionMenu as AnyComponent, { label: p.menuTitle }, ...items));
  return true;
}

/** The current option's label, or the raw value as text when it is not in the list. */
export function choiceLabel<T>(options: ReadonlyArray<ShChoiceOption<T>>, value: T): string {
  return options.find((o) => Object.is(o.value, value))?.label ?? String(value);
}

/** Picker behavior: `open()` shows the host's context menu, else toggles the inline `list`. */
export function useShChoice<T>(p: ShChoiceProps<T>, popover = false) {
  const ctx = useSh();
  const [expanded, setExpanded] = useState(false);
  const close = () => setExpanded(false);
  const open = () => {
    if (!openHostMenu(ctx, p)) setExpanded(!expanded);
  };
  const list = expanded ? (
    <ShChoiceList
      {...p}
      popover={popover}
      onChange={(v) => {
        p.onChange(v);
        close();
      }}
      onClose={close}
    />
  ) : null;
  return { open, expanded, list };
}

/** Inline list of options (fallback for hosts without a context menu). */
export function ShChoiceList<T>(p: ShChoiceProps<T> & { onClose?: () => void; popover?: boolean }) {
  return (
    <ShFocusable
      className={p.popover ? "sh-choice-list sh-choice-list--popover" : "sh-choice-list"}
      role="listbox"
      aria-label={p.menuTitle}
      onCancel={p.onClose}
    >
      {p.showTitle ? (
        <div className="sh-choice-list__title" aria-hidden="true">
          {p.menuTitle}
        </div>
      ) : null}
      {p.options.map((o, i) => {
        const selected = Object.is(o.value, p.value);
        return (
          <ShFocusable
            key={i}
            className="sh-choice"
            role="option"
            aria-selected={selected}
            disabled={o.disabled}
            onActivate={() => p.onChange(o.value)}
            onCancel={p.onClose}
          >
            <span className="sh-choice__check" aria-hidden="true">
              {selected ? "✓" : ""}
            </span>
            {o.icon ? <span className="sh-choice__icon">{o.icon}</span> : null}
            <span className="sh-choice__text">
              <span className="sh-choice__label">{o.label}</span>
              {o.description ? <span className="sh-choice__desc">{o.description}</span> : null}
            </span>
          </ShFocusable>
        );
      })}
    </ShFocusable>
  );
}

export type ShDropdownRowProps<T = string> = ShChoiceProps<T> &
  Omit<ShRowProps, "control" | "onActivate" | "role" | "ariaChecked" | "children" | "action">;

/** Row with the value in a box with an arrow that opens the host menu (or an inline list). */
export function ShDropdownRow<T>(p: ShDropdownRowProps<T>) {
  const { options, value, onChange, menuTitle, showTitle, ...row } = p;
  const choice = useShChoice({ options, value, onChange, menuTitle, showTitle });
  return (
    <>
      <ShRow
        {...row}
        control={<ValueBox>{choiceLabel(options, value)}</ValueBox>}
        onActivate={choice.open}
        ariaHasPopup="listbox"
        ariaExpanded={choice.expanded}
      />
      {choice.list}
    </>
  );
}

export interface ShDropdownChipProps<T = string> extends ShChoiceProps<T> {
  icon?: ReactNode;
  /** A small uppercase label before the value ("Order by"). */
  label?: ReactNode;
}

/** Filter chip ("All levels ▾") with the same picker behavior; the inline list is a popover. */
export function ShDropdownChip<T>(p: ShDropdownChipProps<T>) {
  const choice = useShChoice(p, true);
  return (
    <span className="sh-dropdown">
      <ShFocusable
        as="button"
        className="sh-chip"
        aria-haspopup="listbox"
        aria-expanded={choice.expanded}
        onActivate={choice.open}
      >
        {p.icon}
        {p.label ? <span className="sh-chip__label">{p.label}</span> : null}
        <span>{choiceLabel(p.options, p.value)}</span>
        <span className="sh-caret" aria-hidden="true">
          ▾
        </span>
      </ShFocusable>
      {choice.list}
    </span>
  );
}

export interface ShDropdownBoxProps<T = string> extends ShChoiceProps<T> {
  /** Width in px; the value's width by default. */
  width?: number;
  disabled?: boolean;
}

/** The dropdown's value box alone, for a row that holds other controls beside it; named by the
 *  menu title and its value. Its own list opens under it. */
export function ShDropdownBox<T>(p: ShDropdownBoxProps<T>) {
  const choice = useShChoice(p, true);
  const id = useId();
  return (
    <span className="sh-dropdown">
      <ShFocusable
        as="button"
        className="sh-pill sh-dropdown-box"
        style={p.width ? { width: `${p.width}px` } : undefined}
        aria-haspopup="listbox"
        aria-expanded={choice.expanded}
        aria-labelledby={`${id}-title ${id}-value`}
        disabled={p.disabled}
        onActivate={choice.open}
      >
        <span className="sh-sr-only" id={`${id}-title`}>
          {p.menuTitle}
        </span>
        <span className="sh-dropdown-box__value" id={`${id}-value`}>
          {choiceLabel(p.options, p.value)}
        </span>
        <ShIcon name="chevron" className="sh-pill__caret" />
      </ShFocusable>
      {choice.list}
    </span>
  );
}
