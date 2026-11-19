import { createElement, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { useSh } from "../provider";
import type { ShContextValue } from "../provider";
import { ShRow, ValueBox } from "../controls";
import type { ShRowProps } from "../controls";

export interface ShChoiceOption<T extends string = string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface ShChoiceProps<T extends string = string> {
  /** Usually more than 4 options; 2 to 4 belong in ShSegmented. */
  options: ReadonlyArray<ShChoiceOption<T>>;
  value: T;
  onChange: (value: T) => void;
  /** Title of the host context menu and accessible name of the inline list. */
  menuTitle: string;
}

type AnyComponent = ComponentType<Record<string, unknown>>;

// Needs all three menu members; false when one is missing.
function openHostMenu<T extends string>(ctx: ShContextValue, p: ShChoiceProps<T>): boolean {
  const { openMenu, ActionMenu, ActionMenuItem } = ctx.ui.choice ?? {};
  if (!openMenu || !ActionMenu || !ActionMenuItem) return false;
  const items = p.options.map((o) =>
    createElement(
      ActionMenuItem as AnyComponent,
      { key: o.value, disabled: o.disabled, onSelected: () => p.onChange(o.value) },
      o.label,
    ),
  );
  openMenu(createElement(ActionMenu as AnyComponent, { label: p.menuTitle }, ...items));
  return true;
}

/** The current option's label, or the raw value when it is not in the list. */
export function choiceLabel<T extends string>(
  options: ReadonlyArray<ShChoiceOption<T>>,
  value: T,
): string {
  return options.find((o) => o.value === value)?.label ?? value;
}

/** Picker behavior: `open()` shows the host's context menu, else toggles the inline `list`. */
export function useShChoice<T extends string>(p: ShChoiceProps<T>, popover = false) {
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
export function ShChoiceList<T extends string>(
  p: ShChoiceProps<T> & { onClose?: () => void; popover?: boolean },
) {
  return (
    <ShFocusable
      className={p.popover ? "sh-choice-list sh-choice-list--popover" : "sh-choice-list"}
      role="listbox"
      aria-label={p.menuTitle}
      onCancel={p.onClose}
    >
      {p.options.map((o) => {
        const selected = o.value === p.value;
        return (
          <ShFocusable
            key={o.value}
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
            <span>{o.label}</span>
          </ShFocusable>
        );
      })}
    </ShFocusable>
  );
}

export type ShDropdownRowProps<T extends string = string> = ShChoiceProps<T> &
  Omit<ShRowProps, "control" | "onActivate" | "role" | "ariaChecked" | "children">;

/** Row with the value in a box with an arrow that opens the host menu (or an inline list). */
export function ShDropdownRow<T extends string>(p: ShDropdownRowProps<T>) {
  const { options, value, onChange, menuTitle, ...row } = p;
  const choice = useShChoice({ options, value, onChange, menuTitle });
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

export interface ShDropdownChipProps<T extends string = string> extends ShChoiceProps<T> {
  icon?: ReactNode;
}

/** Filter chip ("All levels ▾") with the same picker behavior; the inline list is a popover. */
export function ShDropdownChip<T extends string>(p: ShDropdownChipProps<T>) {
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
        <span>{choiceLabel(p.options, p.value)}</span>
        <span className="sh-caret" aria-hidden="true">
          ▾
        </span>
      </ShFocusable>
      {choice.list}
    </span>
  );
}
