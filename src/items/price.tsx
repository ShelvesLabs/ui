import type { ReactNode } from "react";

/** Props of {@link ShPrice}. */
export interface ShPriceProps {
  /** The price to pay, as the caller writes it. */
  final: ReactNode;
  /** The price before the discount. */
  original?: ReactNode;
  /** The discount as written ("-40%"). */
  discount?: ReactNode;
  /** Read before the struck price ("Original price"). */
  originalLabel?: string;
}

/** A price, with a discount block and the struck original price when there is a discount. */
export function ShPrice(p: ShPriceProps) {
  return (
    <span className="sh-price">
      {p.discount ? <span className="sh-price__discount">{p.discount}</span> : null}
      {p.original ? (
        <s className="sh-price__original">
          {p.originalLabel ? <span className="sh-sr-only">{p.originalLabel} </span> : null}
          {p.original}
        </s>
      ) : null}
      <span className="sh-price__final">{p.final}</span>
    </span>
  );
}

/** Props of {@link ShDateMark}. */
export interface ShDateMarkProps {
  /** The full date, which names the mark. */
  label: string;
  /** The month, short; shown unless `live` is set. */
  month?: ReactNode;
  /** The day of the month; shown unless `live` is set. */
  day?: ReactNode;
  /** In place of the date while the event runs ("Live"). */
  live?: ReactNode;
}

/** A month over a day, or a live text, for an event over a card's art. */
export function ShDateMark(p: ShDateMarkProps) {
  return (
    <span
      className="sh-date-mark"
      data-sh-live={p.live ? "true" : undefined}
      role="img"
      aria-label={p.label}
    >
      {p.live ? (
        <span className="sh-date-mark__live">{p.live}</span>
      ) : (
        <>
          <span className="sh-date-mark__month">{p.month}</span>
          <span className="sh-date-mark__day">{p.day}</span>
        </>
      )}
    </span>
  );
}
