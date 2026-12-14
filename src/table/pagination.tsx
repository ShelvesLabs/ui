import { ShCircleButton } from "../controls";
import { ShFocusable } from "../focus";
import { ShIcon } from "../icons";

/** Props of {@link ShPagination}. */
export interface ShPaginationProps {
  /** The page shown, from 0. */
  page: number;
  /** How many pages there are. */
  count: number;
  /** Runs with the page to show, from 0. */
  onPageChange: (page: number) => void;
  /** Where the pages are, in the caller's words ("Page 2 of 7"), read as it changes. */
  positionText: string;
  /** The names of the buttons, also the footer texts of L1 and R1. */
  previousLabel: string;
  /** Name of the next button and footer text of R1. */
  nextLabel: string;
}

/** A step through pages: the previous and next buttons around the position, and L1 and R1 from
 *  anywhere inside; at either end the button fades and the bumper's press goes on. */
export function ShPagination(p: ShPaginationProps) {
  const go = (by: -1 | 1) => {
    const next = p.page + by;
    if (next < 0 || next >= p.count) return false;
    p.onPageChange(next);
    return true;
  };
  return (
    <ShFocusable
      className="sh-pagination"
      flow="horizontal"
      onBumper={go}
      hints={{ BUMPER_LEFT: p.previousLabel, BUMPER_RIGHT: p.nextLabel }}
    >
      <ShCircleButton
        icon={<ShIcon name="chevron" className="sh-pager-back" />}
        label={p.previousLabel}
        disabled={p.page <= 0}
        onActivate={() => go(-1)}
      />
      <span className="sh-pagination__text" aria-live="polite">
        {p.positionText}
      </span>
      <ShCircleButton
        icon={<ShIcon name="chevron" />}
        label={p.nextLabel}
        disabled={p.page >= p.count - 1}
        onActivate={() => go(1)}
      />
    </ShFocusable>
  );
}
