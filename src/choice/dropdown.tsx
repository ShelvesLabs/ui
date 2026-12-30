import { useContext, useId, useRef, useState } from "react";
import type { ReactNode, Ref } from "react";
import {
  ShFocusable,
  closeOnCancel,
  focusElement,
  useCloseOnCancel,
  useFocusOnOpen,
} from "../focus";
import { RootElement, showInHostModal, useDialogClose, useLent, useSh } from "../provider";
import type { ShContextValue } from "../provider";
import { ShModal } from "../dialogs";
import { ShIcon } from "../icons";
import { cx } from "../kernel";
import { ShSegmented, ValueBox } from "../controls";
import type { ShRowProps } from "../controls";
import { OwnRow, plainRow } from "../controls/row";
import { anchorOf, openHostMenu } from "./host-menu";
import { sitsInline } from "./presentation";
import type { ShChoicePresentation } from "./presentation";

/** One option of a dropdown or an action list; `value` is what {@link ShChoiceProps} reports. */
export interface ShChoiceOption<T = string> {
  /** Any value; the current option is the one whose value is the same value (`Object.is`). */
  value: T;
  /** The option's text. */
  label: string;
  /** Drawn before the label in the library's own list; the client's menu shows the label alone. */
  icon?: ReactNode;
  /** Up to two lines under the label, in the library's own list only. */
  description?: string;
  /** Shown but not selectable. */
  disabled?: boolean;
}

/** What the dropdowns share: the options, the current value and the change. */
export interface ShChoiceProps<T = string> {
  /** Usually more than 4 options; 2 to 4 belong in ShSegmented. */
  options: ReadonlyArray<ShChoiceOption<T>>;
  /** The current value, matched to an option's value with `Object.is`. */
  value: T;
  /** Gets the value of the option picked. */
  onChange: (value: T) => void;
  /** Title of the host context menu and accessible name of the inline list. */
  menuTitle: string;
  /** Shows the title at the top of the library's own list too. */
  showTitle?: boolean;
}

// The client's menu item takes its text alone, so the current option's mark is part of it.
const markCurrent = <T,>(o: ShChoiceOption<T>, value: T) =>
  Object.is(o.value, value) ? `✓\u00a0${o.label}` : o.label;

// The options as the actions of the host's menu.
const asActions = <T,>(p: ShChoiceProps<T>) => ({
  menuTitle: p.menuTitle,
  actions: p.options.map((o, i) => ({
    id: String(i),
    label: markCurrent(o, p.value),
    disabled: o.disabled,
    onSelect: () => p.onChange(o.value),
  })),
});

// An activation that names no element, as a click on a stop of the library's own, came from the
// root's stop with the focus.
function focused(root?: HTMLElement | null) {
  const held = root?.ownerDocument.activeElement;
  return held && root.contains(held) ? held : undefined;
}

/** The current option's label, or the raw value as text when it is not in the list. */
export function choiceLabel<T>(options: ReadonlyArray<ShChoiceOption<T>>, value: T): string {
  return options.find((o) => Object.is(o.value, value))?.label ?? String(value);
}

const OPTION = '[role="option"]:not([aria-disabled="true"])';

// The trigger is the element right before the list; a row with buttons after it holds its
// activation target inside.
function triggerBefore(list: HTMLElement | null): Element | null {
  const before = list?.previousElementSibling ?? null;
  return before?.querySelector("[aria-haspopup]") ?? before;
}

/**
 * Picker behavior: `open()` shows the host's context menu at the element the activation came
 * from; where the host has no menu, a dialog of the options on its modal stack, which gives focus
 * back to that element when it goes. With neither it toggles the inline `list`, which takes focus
 * when it opens and gives it back to the element right before it when it closes. `triggerProps`
 * go on the trigger: B on it closes the open list.
 */
export function useShChoice<T>(p: ShChoiceProps<T>, popover = false) {
  const ctx = useSh();
  const { ui } = ctx;
  const [expanded, setExpanded] = useState(false);
  const listRef = useRef<HTMLElement>(null);
  const root = useContext(RootElement);
  useFocusOnOpen(expanded, listRef, OPTION, '[aria-selected="true"]');

  // Focus goes back while the list is still there, so it never sits on a removed option.
  const close = () => {
    focusElement(ui, triggerBefore(listRef.current));
    setExpanded(false);
  };
  const open = (evt?: unknown) => {
    if (expanded) close();
    else if (!openElsewhere(ctx, p, anchorOf(evt) ?? focused(root?.current))) setExpanded(true);
  };
  const list = expanded ? (
    <ShChoiceList
      {...p}
      popover={popover}
      listRef={listRef}
      onChange={(v) => {
        p.onChange(v);
        close();
      }}
      onClose={close}
    />
  ) : null;
  const triggerProps = useCloseOnCancel(expanded, close);
  return { open, expanded, list, triggerProps };
}

/** Props of {@link ShChoiceDialog}. */
export interface ShChoiceDialogProps<T = string> extends ShChoiceProps<T> {
  /** B, Escape or the host closing the dialog, without a pick. */
  onCancel?: () => void;
  /** Passed by the host's modal stack. */
  closeModal?: () => void;
}

/** The options in a dialog under the menu title, the current one marked and focused first. A pick
 *  reports its value and closes the dialog; B closes it with nothing picked. */
export function ShChoiceDialog<T>(p: ShChoiceDialogProps<T>) {
  const { closeModal, onCancel, onChange, ...choice } = p;
  const close = useDialogClose(closeModal);
  const listRef = useRef<HTMLElement>(null);
  useFocusOnOpen(true, listRef, OPTION, '[aria-selected="true"]');
  const pick = (v: T) => {
    close?.();
    onChange(v);
  };
  return (
    <ShModal title={p.menuTitle} size="narrow" onCancel={onCancel} closeModal={closeModal}>
      <ShChoiceList {...choice} showTitle={false} onChange={pick} listRef={listRef} />
    </ShModal>
  );
}

// The host's menu, or else a dialog on its modal stack, at the element the choice opened from.
const openElsewhere = <T,>(ctx: ShContextValue, p: ShChoiceProps<T>, from: unknown) =>
  openHostMenu(ctx, asActions(p), from) || openChoiceDialog(ctx, p, from);

// The dialog's pick and B give focus back to the element the choice was opened from.
function openChoiceDialog<T>(ctx: ShContextValue, p: ShChoiceProps<T>, from: unknown) {
  const back = () => focusElement(ctx.ui, from as Element | undefined);
  const onChange = (v: T) => {
    back();
    p.onChange(v);
  };
  const dialog = <ShChoiceDialog {...p} onChange={onChange} onCancel={back} />;
  return showInHostModal(ctx, dialog, Boolean(ctx.ui.dialogs?.DialogFrame)) !== null;
}

/** Inline list of options (fallback for hosts without a context menu). */
export function ShChoiceList<T>(
  p: ShChoiceProps<T> & {
    /** B on the list, to close it. */
    onClose?: () => void;
    /** Draws the list floating over the page, under the control that opened it. */
    popover?: boolean;
    /** Gets the list's element, to move focus into it. */
    listRef?: Ref<HTMLElement>;
  },
) {
  const { ui } = useSh();
  const cancel = p.onClose ? closeOnCancel(ui, p.onClose) : {};
  return (
    <ShFocusable
      className={p.popover ? "sh-choice-list sh-choice-list--popover" : "sh-choice-list"}
      role="listbox"
      aria-label={p.menuTitle}
      onCancel={p.onClose}
      elementRef={p.listRef}
    >
      {p.showTitle ? (
        <div className="sh-choice-list__title" aria-hidden="true">
          {p.menuTitle}
        </div>
      ) : null}
      {p.options.map((o, i) => (
        <ChoiceOption
          key={i}
          option={o}
          selected={Object.is(o.value, p.value)}
          onPick={p.onChange}
          cancel={cancel}
        />
      ))}
    </ShFocusable>
  );
}

function ChoiceOption<T>(p: {
  option: ShChoiceOption<T>;
  selected: boolean;
  onPick: (value: T) => void;
  cancel: Partial<ReturnType<typeof closeOnCancel>>;
}) {
  const o = p.option;
  return (
    <ShFocusable
      className="sh-choice"
      role="option"
      aria-selected={p.selected}
      disabled={o.disabled}
      onActivate={() => p.onPick(o.value)}
      {...p.cancel}
    >
      <span className="sh-choice__check" aria-hidden="true">
        {p.selected ? "✓" : ""}
      </span>
      {o.icon ? <span className="sh-choice__icon">{o.icon}</span> : null}
      <span className="sh-choice__text">
        <span className="sh-choice__label">{o.label}</span>
        {o.description ? <span className="sh-choice__desc">{o.description}</span> : null}
      </span>
    </ShFocusable>
  );
}

/** Props of {@link ShDropdownRow}: the choice and a row's props. */
export type ShDropdownRowProps<T = string> = ShChoiceProps<T> &
  Omit<ShRowProps, "control" | "onActivate" | "role" | "ariaChecked" | "children" | "action"> & {
    /** Where the options are offered; one option, or more than four, always stay in the menu.
     *  @default "menu" */
    presentation?: ShChoicePresentation;
  };

type ChoiceRowProps<T> = Omit<ShDropdownRowProps<T>, "presentation">;

// The client's picker hands back the option it was given; anything that names no place in the list
// is no choice.
function pickAt<T>(p: ChoiceRowProps<T>, data: unknown) {
  const option = typeof data === "number" ? p.options[data] : undefined;
  if (option) p.onChange(option.value);
}

// The client's picker row names an option by its `data`, a text or a number, so each option goes
// by its place in the list. It takes no description, and draws every option it is given as one to
// pick, so a row with either, or with a value outside its options, stays the library's.
function pickerProps<T>(p: ChoiceRowProps<T>) {
  const at = p.options.findIndex((o) => Object.is(o.value, p.value));
  const plain =
    at >= 0 &&
    p.description === undefined &&
    plainRow(p, "options value onChange menuTitle showTitle disabled") &&
    p.options.every((o) => !o.disabled);
  if (!plain) return undefined;
  return {
    label: p.label,
    rgOptions: p.options.map((o, data) => ({ data, label: o.label })),
    selectedOption: at,
    onChange: (picked?: { data?: unknown }) => pickAt(p, picked?.data),
    disabled: p.disabled,
  };
}

/** Row with the value in a box with an arrow that opens the host menu (or an inline list). The
 *  client's picker row when the host lends it. A short choice can sit on the row instead, by
 *  `presentation`. */
export function ShDropdownRow<T>(p: ShDropdownRowProps<T>) {
  const { presentation, ...row } = p;
  const labels = p.options.map((o) => o.label);
  return sitsInline(labels, presentation) ? <InlineChoiceRow {...row} /> : <MenuRow {...row} />;
}

/** Row with the options as buttons at its end, or under a label that would get too little room. */
export function InlineChoiceRow<T>(p: ChoiceRowProps<T>) {
  const { options, value, onChange, menuTitle, showTitle: _, autoFocus, ...row } = p;
  return (
    <OwnRow
      {...row}
      className={cx("sh-choice-row", row.className)}
      focusWithin
      control={
        <ShSegmented
          // The options go by their place, as a value may be anything.
          options={options.map((o, at) => ({
            value: String(at),
            label: o.label,
            disabled: o.disabled,
          }))}
          value={String(options.findIndex((o) => Object.is(o.value, value)))}
          onChange={(at) => onChange(options[Number(at)].value)}
          ariaLabel={menuTitle}
          disabled={p.disabled}
          autoFocus={autoFocus}
        />
      }
    />
  );
}

function MenuRow<T>(p: ChoiceRowProps<T>) {
  return useLent("row", "choice.PickerRow", pickerProps(p), <OwnDropdownRow {...p} />, p.indent);
}

function OwnDropdownRow<T>(p: ChoiceRowProps<T>) {
  const { options, value, onChange, menuTitle, showTitle, ...row } = p;
  const choice = useShChoice({ options, value, onChange, menuTitle, showTitle });
  return (
    <>
      <OwnRow
        {...row}
        control={<ValueBox>{choiceLabel(options, value)}</ValueBox>}
        onActivate={choice.open}
        ariaHasPopup="listbox"
        ariaExpanded={choice.expanded}
        {...choice.triggerProps}
      />
      {choice.list}
    </>
  );
}

/** Props of {@link ShDropdownChip}. */
export interface ShDropdownChipProps<T = string> extends ShChoiceProps<T> {
  /** Drawn before the label and the value. */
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
        {...choice.triggerProps}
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

/** Props of {@link ShDropdownBox}. */
export interface ShDropdownBoxProps<T = string> extends ShChoiceProps<T> {
  /** Width in px; the value's width by default. */
  width?: number;
  /** The box runs nothing. */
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
        {...choice.triggerProps}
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
