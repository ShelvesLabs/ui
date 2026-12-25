import { act } from "react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as main from "../src";
import { ShEntryRow, ShMediaCard, ShResultRow, ShRow } from "../src";
import { ShScrollingText } from "../src/scrolling-text";
import { FOCUSED_TEXT } from "../src/scrolling-text/scrolling-text";
import { readCss, render, withProvider } from "./helpers";

class FakeObserver {
  static all: FakeObserver[] = [];
  targets: Element[] = [];
  constructor(readonly callback: () => void) {
    FakeObserver.all.push(this);
  }
  observe(target: Element) {
    this.targets.push(target);
  }
  disconnect() {
    this.targets = [];
  }
}

const observing = () => FakeObserver.all.filter((o) => o.targets.length > 0);
const resized = () =>
  act(() => {
    for (const observer of observing()) observer.callback();
  });

// The line's width and the box's, as the layout would give them.
let widths = { line: 0, box: 0 };
const motions: Array<{
  keyframes: Keyframe[];
  options: KeyframeAnimationOptions;
  cancel: () => void;
}> = [];
let reduced = false;

function define(name: string, get: (this: HTMLElement) => number) {
  Object.defineProperty(HTMLElement.prototype, name, { configurable: true, get });
}

beforeEach(() => {
  widths = { line: 300, box: 200 };
  reduced = false;
  motions.length = 0;
  FakeObserver.all = [];
  const win = window as unknown as Record<string, unknown>;
  win.ResizeObserver = FakeObserver;
  win.matchMedia = (query: string) => ({ matches: reduced && query.includes("reduce") });
  define("offsetWidth", function () {
    return this.classList.contains("sh-scrolling-text__line") ? widths.line : 0;
  });
  define("clientWidth", function () {
    return this.classList.contains("sh-scrolling-text") ? widths.box : 0;
  });
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    value(keyframes: Keyframe[], options: KeyframeAnimationOptions) {
      const motion = { keyframes, options, cancel: vi.fn() };
      motions.push(motion);
      return motion;
    },
  });
});

afterEach(() => {
  const win = window as unknown as Record<string, unknown>;
  delete win.ResizeObserver;
  delete win.matchMedia;
  for (const name of ["offsetWidth", "clientWidth", "animate"])
    delete (HTMLElement.prototype as unknown as Record<string, unknown>)[name];
});

// What the stylesheet's transition does when the focus comes or goes.
function focusChanged(text: Element) {
  const end = new Event("transitionend", { bubbles: true });
  Object.assign(end, { propertyName: "--sh-scrolling-focus" });
  act(() => {
    text.dispatchEvent(end);
  });
}

function focusOn(el: Element | null) {
  act(() => (el as HTMLElement).focus());
}

const LONG = "A name far too long for the row it sits in";
const scrolling = (text: string) => <ShScrollingText>{text}</ShScrollingText>;

function row() {
  const { container } = render(
    withProvider(
      <>
        <ShRow label={scrolling(LONG)} onActivate={() => undefined} />
        <ShRow label="Next" onActivate={() => undefined} />
      </>,
    ),
  );
  const [first, second] = Array.from(container.querySelectorAll<HTMLElement>(".sh-row"));
  const text = first.querySelector(".sh-scrolling-text") as HTMLElement;
  return { first, second, text };
}

describe("Scrolling text", () => {
  it("rests on one line, cut by the stylesheet, until the focus comes", () => {
    const { text } = row();
    expect(text.closest(".sh-row__label")).not.toBeNull();
    expect(text.querySelector(".sh-scrolling-text__line")?.textContent).toBe(LONG);
    expect(observing()).toEqual([]);
    expect(motions).toEqual([]);
    expect(text.hasAttribute("data-sh-moving")).toBe(false);
  });

  it("moves a text that does not fit, at a steady speed, while its row has the focus", () => {
    const { first, text } = row();
    focusOn(first);
    focusChanged(text);
    expect(observing().map((o) => o.targets)).toEqual([[text]]);
    resized();
    expect(text.hasAttribute("data-sh-moving")).toBe(true);
    expect(motions).toHaveLength(1);
    const [{ keyframes, options }] = motions;
    expect(options).toEqual({ duration: 5500, iterations: Number.POSITIVE_INFINITY });
    expect(keyframes.map((k) => [k.offset, k.transform])).toEqual([
      [0, "translateX(0)"],
      [1000 / 5500, "translateX(0)"],
      [3500 / 5500, "translateX(-100px)"],
      [5000 / 5500, "translateX(-100px)"],
      [1, "translateX(0)"],
    ]);
    expect(keyframes[3].easing).toBe("ease-in-out");
  });

  it("keeps its movement when the box is read again at the same width, and follows a new one", () => {
    const { first, text } = row();
    focusOn(first);
    focusChanged(text);
    resized();
    resized();
    expect(motions).toHaveLength(1);
    widths.box = 250;
    resized();
    expect(motions).toHaveLength(2);
    expect(motions[0].cancel).toHaveBeenCalled();
    expect(motions[1].keyframes[2].transform).toBe("translateX(-50px)");
  });

  it("stays still when the text fits", () => {
    widths = { line: 180, box: 200 };
    const { first, text } = row();
    focusOn(first);
    focusChanged(text);
    resized();
    expect(motions).toEqual([]);
    expect(text.hasAttribute("data-sh-moving")).toBe(false);
  });

  it("stays still under reduced motion, without reading the box", () => {
    reduced = true;
    const { first, text } = row();
    focusOn(first);
    focusChanged(text);
    expect(observing()).toEqual([]);
    expect(motions).toEqual([]);
  });

  it("stops and goes back to its start when the focus leaves", () => {
    const { first, second, text } = row();
    focusOn(first);
    focusChanged(text);
    resized();
    focusOn(second);
    focusChanged(text);
    expect(motions[0].cancel).toHaveBeenCalled();
    expect(text.hasAttribute("data-sh-moving")).toBe(false);
    expect(observing()).toEqual([]);
  });

  it("follows the client's focus class and a row that holds the focus within", () => {
    const { container } = render(
      withProvider(
        <>
          <ShRow
            label={scrolling(LONG)}
            action={{ label: "Install", onActivate: () => undefined }}
          />
          <span className="sh-row" data-own="">
            {scrolling(LONG)}
          </span>
        </>,
      ),
    );
    const [action, own] = Array.from(container.querySelectorAll<HTMLElement>(".sh-row"));
    const [inAction, inOwn] = Array.from(container.querySelectorAll(".sh-scrolling-text"));
    focusOn(action.querySelector(".sh-btn"));
    focusChanged(inAction);
    act(() => own.classList.add("sh-focus"));
    focusChanged(inOwn);
    resized();
    expect(motions).toHaveLength(2);
    act(() => own.classList.remove("sh-focus"));
    focusChanged(inOwn);
    expect(motions[1].cancel).toHaveBeenCalled();
  });

  it("stays still in a stop of the host's until it has the gamepad focus", () => {
    const FocusTarget = (p: Record<string, unknown>) => (
      <div tabIndex={0} data-sh-target={p["data-sh-target"] as string}>
        {p.children as ReactNode}
      </div>
    );
    const { container } = render(
      withProvider(<ShRow label={scrolling(LONG)} focusable />, { focus: { FocusTarget } }),
    );
    const stop = container.querySelector<HTMLElement>("[data-sh-target]");
    const text = container.querySelector(".sh-scrolling-text") as Element;
    focusOn(stop);
    focusChanged(text);
    expect(observing()).toEqual([]);
    act(() => stop?.classList.add("gpfocus"));
    focusChanged(text);
    resized();
    expect(motions).toHaveLength(1);
  });

  it("moves at once when it mounts inside a focused stop, and stops when it unmounts", () => {
    const { container, rerender } = render(
      withProvider(<ShRow label={LONG} onActivate={() => undefined} />),
    );
    focusOn(container.querySelector(".sh-row"));
    rerender(withProvider(<ShRow label={scrolling(LONG)} onActivate={() => undefined} />));
    resized();
    expect(motions).toHaveLength(1);
    rerender(withProvider(<ShRow label={LONG} onActivate={() => undefined} />));
    expect(motions[0].cancel).toHaveBeenCalled();
    expect(observing()).toEqual([]);
  });

  it("stays still when it mounts in a focused stop outside a plugin's root", () => {
    const text = <ShScrollingText>{LONG}</ShScrollingText>;
    render(<div className="sh-focus">{text}</div>);
    resized();
    expect(observing()).toEqual([]);
    render(withProvider(<div className="sh-focus">{text}</div>));
    resized();
    expect(motions).toHaveLength(1);
  });

  it("takes no transition but its own", () => {
    const { first, text } = row();
    focusOn(first);
    const other = new Event("transitionend", { bubbles: true });
    Object.assign(other, { propertyName: "opacity" });
    act(() => {
      text.dispatchEvent(other);
    });
    expect(observing()).toEqual([]);
  });

  it("goes into the library's rows and cards, beside a result row's icon and over its art", () => {
    const { container } = render(
      withProvider(
        <>
          <ShRow label={scrolling("Label")} description={scrolling("Description")} />
          <ShEntryRow
            icon={<span />}
            name={scrolling("Entry")}
            subtitle={scrolling("1.0.0")}
            onOpen={() => undefined}
          />
          <ShResultRow
            title={scrolling("Result")}
            icon={<span className="mark" />}
            detail={scrolling("Detail")}
          />
          <ShMediaCard
            title={scrolling("Card")}
            label="Card"
            size="wide"
            fill="#123"
            caption={scrolling("2 h played")}
          />
        </>,
      ),
    );
    const lines = Array.from(container.querySelectorAll(".sh-scrolling-text"), (el) => [
      el.parentElement?.className,
      el.textContent,
    ]);
    expect(lines).toEqual([
      ["sh-row__label", "Label"],
      ["sh-row__desc", "Description"],
      ["sh-row__label", "Entry"],
      ["sh-row__desc", "1.0.0"],
      ["sh-art-box__title", "Result"],
      ["sh-row__label", "Result"],
      ["sh-row__desc sh-truncate", "Detail"],
      ["sh-media-card__title", "Card"],
      ["sh-media-card__caption", "2 h played"],
    ]);
    const icon = container.querySelector(".sh-result-row .mark")?.parentElement;
    expect(icon?.nextElementSibling?.classList.contains("sh-scrolling-text")).toBe(true);
    expect(container.querySelector(".sh-media-card")?.getAttribute("aria-label")).toBe("Card");
  });

  it("stays out of the package entry, for the plugins that do not draw it", () => {
    expect("ShScrollingText" in main).toBe(false);
  });

  it("has the stylesheet set the focus property on the selectors the script reads", () => {
    const base = readCss("base.css");
    const selectors = FOCUSED_TEXT.split(/, (?=:where)/);
    expect(base).toContain(`${selectors.join(",\n")} { --sh-scrolling-focus: 1; }`);
    expect(base).toMatch(/@property --sh-scrolling-focus \{[^}]*syntax: "<number>"/);
    expect(base).toContain("transition: --sh-scrolling-focus 1ms;");
    expect(base).toContain(
      ".sh-result-row .sh-row__label:has(> .sh-scrolling-text) { display: flex; align-items: center; }",
    );
    expect(base).toContain(".sh-art-box__title .sh-scrolling-text { white-space: normal; }");
  });
});
