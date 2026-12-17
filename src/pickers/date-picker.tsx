import { useId, useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import { ShFocusable, useShFocusAtMount } from "../focus";
import type { ShDirection } from "../focus";
import { ShIcon } from "../icons";
import { useDialogClose } from "../provider";
import { ShButton, ShButtonSet, ShRow, ValueBox } from "../controls";
import { ShModal } from "../dialogs";
import { addMonths, dayFormat, dayOf, monthOf, sameMonth, textOf, today, weekdayOf } from "./date";
import { useOpening } from "./opening";

/** The texts of a date picker; the library has none of its own. */
export interface ShDatePickerTexts {
  /** Names and footer texts of the month before and the month after. */
  previous: string;
  /** Name of the button for the month after. */
  next: string;
  /** Footer text of A on the days. */
  choose?: string;
}

/** Props of {@link ShDatePicker}. */
export interface ShDatePickerProps {
  /** A `YYYY-MM-DD` date, or none. */
  value?: string;
  /** Runs with the chosen `YYYY-MM-DD` date. */
  onChange: (date: string) => void;
  /** The picker's accessible names and footer texts. */
  texts: ShDatePickerTexts;
  /** The earliest and the latest date that can be chosen. */
  min?: string;
  /** The latest date that can be chosen, `YYYY-MM-DD`. */
  max?: string;
  /** Language tag for the month and weekday names; the default language otherwise. */
  locale?: string;
  /** The weekday the weeks start on, 0 for Sunday to 6 for Saturday; Monday by default. */
  firstDay?: number;
  /** The day marked as today; the local date by default. */
  today?: string;
  /** The days take the focus once, when they mount. */
  autoFocus?: boolean;
  /** B or Escape on the days. */
  onCancel?: () => void;
}

// 1970-01-04, the first Sunday counted.
const SUNDAY = 3;

const keepClick = (e: MouseEvent) => e.stopPropagation();

function weeksOf(first: number, length: number, lead: number): Array<Array<number | null>> {
  const cells: Array<number | null> = Array.from({ length: lead }, () => null);
  for (let at = 0; at < length; at++) cells.push(first + at);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}

/** A month of days to choose one from, by the D-pad, the bumpers, touch or a pointer. */
export function ShDatePicker(p: ShDatePickerProps) {
  const id = useId();
  const focusRef = useShFocusAtMount(p.autoFocus);
  const low = dayOf(p.min) ?? Number.NEGATIVE_INFINITY;
  const high = dayOf(p.max) ?? Number.POSITIVE_INFINITY;
  const fit = (day: number) => Math.min(high, Math.max(low, day));
  const now = dayOf(p.today) ?? today();
  const chosen = dayOf(p.value);
  // The cursor follows a new value from the caller, and stays where the D-pad put it otherwise.
  const [moved, setMoved] = useState<{ day: number; value?: string }>();
  const cursor = moved && moved.value === p.value ? moved.day : fit(chosen ?? now);
  const month = monthOf(cursor);
  const firstDay = p.firstDay ?? 1;

  const go = (day: number, inMonth = false) => {
    const next = fit(day);
    if (next === cursor || (inMonth && !sameMonth(next, cursor))) return false;
    setMoved({ day: next, value: p.value });
    return true;
  };
  const choose = (day: number) => {
    setMoved({ day, value: p.value });
    p.onChange(textOf(day));
  };
  const onDays = (dir: ShDirection) =>
    dir === "left" || dir === "right"
      ? go(cursor + (dir === "left" ? -1 : 1))
      : go(cursor + (dir === "up" ? -7 : 7), true);

  const title = dayFormat(p.locale, { month: "long", year: "numeric" })(cursor);
  const weekday = dayFormat(p.locale, { weekday: "short" });
  const full = dayFormat(p.locale, { dateStyle: "full" });
  const lead = (weekdayOf(month.first) - firstDay + 7) % 7;

  return (
    <ShFocusable className="sh-date-picker" flow="vertical">
      <ShFocusable className="sh-date-picker__head" flow="horizontal">
        <ShButton
          shape="square"
          icon={<ShIcon name="chevron" className="sh-flip" />}
          ariaLabel={p.texts.previous}
          disabled={month.first - 1 < low}
          onActivate={() => go(addMonths(cursor, -1))}
        />
        <span className="sh-date-picker__month">{title}</span>
        <ShButton
          shape="square"
          icon={<ShIcon name="chevron" />}
          ariaLabel={p.texts.next}
          disabled={month.first + month.length > high}
          onActivate={() => go(addMonths(cursor, 1))}
        />
      </ShFocusable>
      <ShFocusable
        className="sh-days"
        role="grid"
        aria-label={title}
        aria-activedescendant={`${id}-${cursor}`}
        elementRef={p.autoFocus ? focusRef : undefined}
        onActivate={() => choose(cursor)}
        okLabel={p.texts.choose}
        onDirection={onDays}
        onBumper={(dir) => go(addMonths(cursor, dir))}
        hints={{ BUMPER_LEFT: p.texts.previous, BUMPER_RIGHT: p.texts.next }}
        onCancel={p.onCancel}
      >
        <div className="sh-days__week sh-days__names" role="row" onClick={keepClick}>
          {Array.from({ length: 7 }, (_, at) => (
            <span key={at} role="columnheader">
              {weekday(SUNDAY + ((firstDay + at) % 7))}
            </span>
          ))}
        </div>
        {weeksOf(month.first, month.length, lead).map((week) => (
          <div key={week.find((d) => d !== null)} className="sh-days__week" role="row">
            {week.map((day, at) => {
              if (day === null) return <span key={at} role="gridcell" onClick={keepClick} />;
              const out = day < low || day > high;
              return (
                <span
                  key={day}
                  id={`${id}-${day}`}
                  className="sh-day"
                  role="gridcell"
                  aria-label={full(day)}
                  aria-selected={day === chosen}
                  aria-current={day === now ? "date" : undefined}
                  aria-disabled={out || undefined}
                  data-sh-cursor={day === cursor ? "true" : undefined}
                  onClick={(e) => {
                    keepClick(e);
                    if (!out) choose(day);
                  }}
                >
                  {day - month.first + 1}
                </span>
              );
            })}
          </div>
        ))}
      </ShFocusable>
    </ShFocusable>
  );
}

/** Props of {@link ShDateRow}. */
export interface ShDateRowProps
  extends Omit<ShDatePickerProps, "texts" | "autoFocus" | "onCancel"> {
  /** The setting's name. */
  label: ReactNode;
  /** A line under the name. */
  description?: ReactNode;
  /** An icon at the row's start. */
  icon?: ReactNode;
  /** The dialog's title. */
  title: string;
  /** `none` stands for no date; `clear` is the footer text of the clear action. */
  texts: ShDatePickerTexts & { none: string; cancel: string; clear?: string };
  /** Reports no date, by `SECONDARY` on the row. */
  onClear?: () => void;
  /** Indent level of the row, in steps; none by default. */
  indent?: number;
  /** Dims the row and ignores activation. */
  disabled?: boolean;
}

type Choosing = Omit<ShDateRowProps, "label" | "description" | "icon" | "indent" | "disabled">;

function DateChoosing(p: Choosing & { close?: () => void; inPlace?: boolean }) {
  const close = useDialogClose(p.close);
  const { title, texts, onClear: _clear, close: _close, inPlace, ...picker } = p;
  const days = (
    <ShDatePicker
      {...picker}
      texts={texts}
      autoFocus
      onCancel={inPlace ? close : undefined}
      onChange={(date) => {
        p.onChange(date);
        close?.();
      }}
    />
  );
  const cancel = (
    <ShButtonSet fill>
      <ShButton shape="wide" onActivate={() => close?.()}>
        {texts.cancel}
      </ShButton>
    </ShButtonSet>
  );
  if (inPlace) {
    return (
      <>
        {days}
        {cancel}
      </>
    );
  }
  return (
    <ShModal title={title} size="narrow" actions={cancel}>
      {days}
    </ShModal>
  );
}

/**
 * A row with the date at its end; activation opens the date picker, and a choice reports it.
 *
 * @example
 * <ShDateRow
 *   label="Starts on"
 *   title="Start date"
 *   value={start}
 *   onChange={setStart}
 *   texts={{ previous: "Previous month", next: "Next month", none: "No date", cancel: "Cancel" }}
 * />
 */
export function ShDateRow(p: ShDateRowProps) {
  const { label, description, icon, indent, disabled, ...choosing } = p;
  const opening = useOpening();
  const day = dayOf(p.value);
  const shown =
    day === undefined ? p.texts.none : dayFormat(p.locale, { dateStyle: "medium" })(day);
  const clear = p.onClear && day !== undefined && !disabled ? p.onClear : undefined;
  return (
    <>
      <ShRow
        label={label}
        description={description}
        icon={icon}
        indent={indent}
        disabled={disabled}
        control={<ValueBox>{shown}</ValueBox>}
        onActivate={() => opening.toggle(<DateChoosing {...choosing} />)}
        onSecondary={clear}
        secondaryLabel={clear && p.texts.clear}
        ariaHasPopup="dialog"
        ariaExpanded={opening.open}
      />
      {opening.place(<DateChoosing {...choosing} close={opening.close} inPlace />)}
    </>
  );
}
