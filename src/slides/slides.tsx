import { type MouseEvent, type ReactNode, type Ref, useRef } from "react";
import { ShFocusable, focusElement } from "../focus";
import type { ShDirection, ShHints, ShPress, ShPressButton } from "../focus";
import type { HostUiPort } from "../host-port";
import { useSh } from "../provider";

/** Props of {@link ShSlideStrip}. */
export interface ShSlideStripProps {
  /** How many slides there are. */
  count: number;
  /** The slide shown; the ones before it are done. */
  index: number;
  /** `bars`, one segment per slide filling as they are seen, or `dots`. */
  variant?: "bars" | "dots";
}

/** Where a run of slides is, by shape alone: hidden from assistive technology, which hears the
 *  position from the slides' own text. Never a stop. */
export function ShSlideStrip(p: ShSlideStripProps) {
  return (
    <span className="sh-slide-strip" data-sh-variant={p.variant ?? "bars"} aria-hidden="true">
      {Array.from({ length: p.count }, (_, at) => (
        <span
          // The parts only count the slides, so their place is their key.
          key={at}
          className="sh-slide-strip__part"
          data-sh-step={at < p.index ? "done" : at === p.index ? "current" : undefined}
        />
      ))}
    </span>
  );
}

/** Props of {@link ShSlides}. */
export interface ShSlidesProps {
  /** How many slides there are. */
  count: number;
  /** The slide shown, from 0; the caller holds it. */
  index: number;
  /** Gets the slide to show next, one before or after the current one. */
  onIndexChange: (index: number) => void;
  /** The slides' name as a whole ("Your year in games"). */
  label: string;
  /** Where the current slide is, in the caller's words ("3 of 10"), read with each change. */
  positionText: string;
  /** The current slide. Its figures go as text, so a screen reader reads them. */
  children: ReactNode;
  /** A title over the slide, such as the chapter it belongs to. */
  heading?: ReactNode;
  /** Buttons at the end of the top line, such as a skip to the end. */
  actions?: ReactNode;
  /** Shape of the strip that shows where the slides are. */
  variant?: ShSlideStripProps["variant"];
  /** B: leave the slides. */
  onCancel?: () => void;
  /** Y, with its footer text: an action on the current slide. */
  onOptions?: () => void;
  /** Footer text of Y; the options button shows only with `onOptions`. */
  optionsLabel?: string;
  /** Footer texts of A and the bumpers, in the caller's words. */
  okLabel?: string;
  /** Footer texts of the buttons beyond A and the bumpers. */
  hints?: ShHints;
  /** Changes the slide without the slide's entrance, also when the system asks for no motion. */
  reducedMotion?: boolean;
  /**
   * Any press through the host, D-pad and bumpers included, tried before the slides move; true
   * when handled.
   */
  onPress?: (press: ShPress) => boolean;
  /** Receives the slides' root element. */
  elementRef?: Ref<HTMLElement>;
}

const STEPS: Partial<Record<ShDirection, -1 | 1>> = { left: -1, right: 1 };
const BUMPERS: Partial<Record<ShPressButton, -1 | 1>> = { BUMPER_LEFT: -1, BUMPER_RIGHT: 1 };

// A step to a slide that exists; false at either end, so the press goes on.
function stepper(p: ShSlidesProps) {
  return (by: -1 | 1 | undefined): boolean => {
    const next = p.index + (by ?? 0);
    if (!by || next < 0 || next >= p.count) return false;
    p.onIndexChange(next);
    return true;
  };
}

// The stops that take their own presses and clicks: the library's with an action and native
// controls. The slides are one of them, so a target in none of the others is theirs.
const STOPS = ".sh-focusable, button, a[href], input, select, textarea";

function insideStop(evt: unknown): boolean {
  const target = (evt as { target?: Partial<Element> } | undefined)?.target;
  const stop = target?.closest?.(STOPS);
  return Boolean(stop) && !stop?.classList.contains("sh-slides");
}

// The top line's clicks belong to its buttons.
const keep = (e: MouseEvent) => e.stopPropagation();

// A click or a tap on the right half moves on, on the left half back.
function halves(step: (by: -1 | 1) => boolean) {
  return (e: MouseEvent<HTMLElement>) => {
    e.stopPropagation();
    if (insideStop(e)) return;
    const box = e.currentTarget.getBoundingClientRect();
    step(e.clientX - box.left < box.width / 2 ? -1 : 1);
  };
}

const focusedIn = (el: HTMLElement | null) => Boolean(el?.contains(el.ownerDocument.activeElement));

// Up from the slides goes to the top line's first stop and down from there comes back; while the
// focus is up there, left and right move along it and leave the slide as it is.
function directions(p: ShSlidesProps, ui: HostUiPort) {
  const step = stepper(p);
  return (dir: ShDirection, line: HTMLElement | null): boolean => {
    if (focusedIn(line)) return dir === "down" && focusElement(ui, line?.closest(".sh-slides"));
    if (dir === "up") return focusElement(ui, line?.querySelector(STOPS));
    return step(STEPS[dir]);
  };
}

// The caller's presses come before the bumpers. Without the host's focus there are no bumpers, and
// the keyboard keeps the slides' own keys.
function presses(p: ShSlidesProps, ui: HostUiPort, step: (by: -1 | 1 | undefined) => boolean) {
  const own = p.onPress;
  if (!own || !ui.focus?.FocusTarget) return { onBumper: step };
  return { onPress: (press: ShPress) => own(press) || step(BUMPERS[press.button]) };
}

/**
 * One slide at a time, full in its place, with a strip of where it is: right, R1 and A move on,
 * left and L1 go back, up reaches the top line's actions, and a pointer moves by the half of the
 * slide it touches. A button or a stop inside keeps its own presses and clicks. The slide comes in
 * with a short entrance unless motion is reduced.
 *
 * @example
 * <ShSlides
 *   count={3}
 *   index={index}
 *   onIndexChange={setIndex}
 *   label="Your year in games"
 *   positionText={`${index + 1} of 3`}
 * >
 *   <ShFigure value="412" label="games launched" size="hero" />
 * </ShSlides>
 */
export function ShSlides(p: ShSlidesProps) {
  const { ui } = useSh();
  const top = useRef<HTMLDivElement>(null);
  const step = stepper(p);
  const move = directions(p, ui);
  return (
    <ShFocusable
      className="sh-slides"
      role="region"
      aria-label={p.label}
      data-sh-motion={p.reducedMotion ? "reduced" : undefined}
      onActivate={(evt) => insideStop(evt) || step(1)}
      onDirection={(dir) => move(dir, top.current)}
      {...presses(p, ui, step)}
      onCancel={p.onCancel}
      onOptions={p.onOptions}
      optionsLabel={p.optionsLabel}
      okLabel={p.okLabel}
      hints={p.hints}
      elementRef={p.elementRef}
    >
      <div className="sh-slides__top">
        <ShSlideStrip count={p.count} index={p.index} variant={p.variant} />
        {p.actions ? (
          <div ref={top} className="sh-slides__actions" onClick={keep}>
            {p.actions}
          </div>
        ) : null}
      </div>
      {p.heading ? <div className="sh-slides__heading">{p.heading}</div> : null}
      <div className="sh-slides__stage" aria-live="polite" onClick={halves(step)}>
        <span className="sh-sr-only">{p.positionText}</span>
        <div className="sh-slides__slide" key={p.index}>
          {p.children}
        </div>
      </div>
    </ShFocusable>
  );
}
