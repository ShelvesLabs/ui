import { Children, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode, RefObject } from "react";
import { ShCircleButton } from "../controls";
import { ShFocusable, focusElement } from "../focus";
import { ShIcon } from "../icons";
import { useSh } from "../provider";
import { ShSlideStrip } from "../slides/slides";

/** Props of {@link ShCarousel}. */
export interface ShCarouselProps {
  /** The items, each with its key and a focus stop of its own, such as media cards. */
  children: ReactNode;
  /** How many items a page shows side by side. */
  perPage: number;
  /** The page shown, from 0. */
  page: number;
  /** Runs with the page to show, from 0. */
  onPageChange: (page: number) => void;
  /** The carousel's name ("Recently played"). */
  label: string;
  /** Where the pages are, in the caller's words ("Page 2 of 4"), read as it changes. */
  positionText: string;
  /** The names of the buttons, also the footer texts of L1 and R1. */
  previousLabel: string;
  /** Name of the next button and footer text of R1. */
  nextLabel: string;
}

// A page turned by a bumper takes the items away from under the focus, so the focus goes to the
// first item of the new one once it is drawn.
function useTurn(p: ShCarouselProps, pages: number, track: RefObject<HTMLElement | null>) {
  const { ui } = useSh();
  const [turned, setTurned] = useState(0);
  useEffect(() => {
    if (turned) focusElement(ui, track.current?.firstElementChild);
  }, [turned]);
  const go = (by: -1 | 1) => {
    const next = p.page + by;
    if (next < 0 || next >= pages) return false;
    p.onPageChange(next);
    return true;
  };
  const bump = (by: -1 | 1) => {
    if (!go(by)) return false;
    setTurned((n) => n + 1);
    return true;
  };
  return { go, bump };
}

/** Items a page at a time, side by side: L1 and R1 turn the page, the buttons around the dots do
 *
 * @example
 * <ShCarousel perPage={3} page={page} onPageChange={setPage} label="Recently played" positionText={`Page ${page + 1} of 4`} previousLabel="Previous" nextLabel="Next">
 *   {cards}
 * </ShCarousel>
 *  the same for a pointer, and the dots show where the page is. */
export function ShCarousel(p: ShCarouselProps) {
  const items = Children.toArray(p.children);
  const pages = Math.max(1, Math.ceil(items.length / p.perPage));
  const track = useRef<HTMLElement>(null);
  const { go, bump } = useTurn(p, pages, track);
  return (
    <ShFocusable
      className="sh-carousel"
      role="region"
      aria-label={p.label}
      flow="vertical"
      onBumper={bump}
      hints={{ BUMPER_LEFT: p.previousLabel, BUMPER_RIGHT: p.nextLabel }}
    >
      <ShFocusable
        className="sh-carousel__track"
        flow="horizontal"
        elementRef={track}
        style={{ "--sh-per-page": p.perPage } as CSSProperties}
      >
        {items.slice(p.page * p.perPage, (p.page + 1) * p.perPage)}
      </ShFocusable>
      <div className="sh-carousel__foot">
        <ShCircleButton
          icon={<ShIcon name="chevron" className="sh-pager-back" />}
          label={p.previousLabel}
          disabled={p.page <= 0}
          onActivate={() => go(-1)}
        />
        <ShSlideStrip count={pages} index={p.page} variant="dots" />
        <ShCircleButton
          icon={<ShIcon name="chevron" />}
          label={p.nextLabel}
          disabled={p.page >= pages - 1}
          onActivate={() => go(1)}
        />
        <span className="sh-sr-only" aria-live="polite">
          {p.positionText}
        </span>
      </div>
    </ShFocusable>
  );
}
