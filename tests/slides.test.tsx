import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import * as library from "../src";
import { ShButton } from "../src";
import * as entry from "../src/slides";
import { ShFigure, ShPicturePreview, ShSlideStrip, ShSlides } from "../src/slides";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  press,
  readCss,
  recordListeners,
  render,
  withProvider,
} from "./helpers";
import type { Recorded } from "./helpers";

type Handler = (e: ReturnType<typeof press>["event"]) => boolean;

function Run(p: { count?: number; start?: number; onCancel?: () => void; reduced?: boolean }) {
  const count = p.count ?? 4;
  const [index, setIndex] = useState(p.start ?? 0);
  return (
    <ShSlides
      count={count}
      index={index}
      onIndexChange={setIndex}
      label="Your year"
      positionText={`${index + 1} of ${count}`}
      heading="Your shelves"
      actions={<button type="button">Skip</button>}
      onCancel={p.onCancel}
      reducedMotion={p.reduced}
    >
      <ShFigure value={String(index * 10)} label="games launched" />
    </ShSlides>
  );
}

const shown = (c: HTMLElement) => c.querySelector(".sh-figure__value")?.textContent;
const parts = (c: HTMLElement) =>
  Array.from(c.querySelectorAll(".sh-slide-strip__part"), (part) =>
    part.getAttribute("data-sh-step"),
  );

describe("Slides", () => {
  it("offers its pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual([
      "ShFigure",
      "ShPicturePreview",
      "ShSlideStrip",
      "ShSlides",
    ]);
    for (const name of Object.keys(entry)) expect(name in library, name).toBe(false);
  });

  it("draws the strip by shape alone, the slides before the current one done", () => {
    const { container } = render(
      withProvider(
        <>
          <ShSlideStrip count={4} index={2} />
          <ShSlideStrip count={3} index={0} variant="dots" />
        </>,
      ),
    );
    const [bars, dots] = Array.from(container.querySelectorAll<HTMLElement>(".sh-slide-strip"));
    expect(bars.getAttribute("aria-hidden")).toBe("true");
    expect(bars.dataset.shVariant).toBe("bars");
    expect(dots.dataset.shVariant).toBe("dots");
    expect(parts(bars)).toEqual(["done", "done", "current", null]);
    expect(parts(dots)).toEqual(["current", null, null]);
    expect(container.textContent).toBe("");
  });

  it("sizes a row of dots by its dots and the gaps between them, never by the gaps alone", () => {
    const base = readCss("base.css");
    const px = (rule: RegExp) => Number(base.match(rule)?.[1]);
    const dot = px(/="dots"\] \.sh-slide-strip__part \{ (?:[^}]*; )?width: (\d+)px/);
    const gap = px(/="dots"\] \{ (?:[^}]*; )?gap: (\d+)px/);
    expect(9 * dot + 8 * gap).toBe(136);
  });

  it("moves with the arrows and Enter in the fallback, and lets the press go at either end", () => {
    const onCancel = vi.fn();
    const listeners = recordListeners();
    const { container } = render(withProvider(<Run onCancel={onCancel} />));
    const slides = container.querySelector(".sh-slides") as HTMLElement;
    expect(slides.getAttribute("role")).toBe("region");
    expect(slides.getAttribute("aria-label")).toBe("Your year");
    expect(slides.tabIndex).toBe(0);
    expect(key(slides, "ArrowLeft").defaultPrevented).toBe(false);
    expect(key(slides, "ArrowRight").defaultPrevented).toBe(true);
    expect(shown(container)).toBe("10");
    key(slides, "Enter");
    expect(shown(container)).toBe("20");
    key(slides, "ArrowLeft");
    expect(shown(container)).toBe("10");
    key(slides, "ArrowRight");
    key(slides, "ArrowRight");
    expect(parts(container)).toEqual(["done", "done", "done", "current"]);
    expect(key(slides, "ArrowRight").defaultPrevented).toBe(false);
    key(slides, "Escape");
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(listeners.added).toEqual([]);
    listeners.restore();
  });

  it("moves by the half of the slide a pointer touches, without the click activating too", () => {
    const { container } = render(withProvider(<Run start={1} />));
    const stage = container.querySelector(".sh-slides__stage") as HTMLElement;
    stage.getBoundingClientRect = () => ({ left: 100, width: 400 }) as DOMRect;
    const tap = (clientX: number) =>
      act(() => {
        stage.dispatchEvent(new MouseEvent("click", { bubbles: true, clientX }));
      });
    tap(450);
    expect(shown(container)).toBe("20");
    tap(150);
    tap(299);
    expect(shown(container)).toBe("0");
  });

  it("leaves a click on a stop inside to that stop alone", () => {
    const skip = vi.fn();
    const more = vi.fn();
    const onIndexChange = vi.fn();
    const { container } = render(
      withProvider(
        <ShSlides
          count={3}
          index={1}
          onIndexChange={onIndexChange}
          label="Your year"
          positionText="2 of 3"
          actions={<ShButton onActivate={skip}>Skip</ShButton>}
        >
          <ShButton onActivate={more}>
            <span className="inner">More</span>
          </ShButton>
          <button type="button" className="native">
            Native
          </button>
        </ShSlides>,
      ),
    );
    const stage = container.querySelector(".sh-slides__stage") as HTMLElement;
    stage.getBoundingClientRect = () => ({ left: 0, width: 400 }) as DOMRect;
    click(container.querySelector(".sh-slides__actions .sh-btn"));
    click(stage.querySelector(".inner"));
    click(stage.querySelector(".native"));
    expect([skip.mock.calls.length, more.mock.calls.length]).toEqual([1, 1]);
    expect(onIndexChange).not.toHaveBeenCalled();
    click(container.querySelector(".sh-slides__heading") ?? container.querySelector(".sh-slides"));
    expect(onIndexChange.mock.calls).toEqual([[2]]);
  });

  it("reads the position and the slide as they change, the slide drawn anew", () => {
    const { container } = render(withProvider(<Run />));
    const stage = container.querySelector(".sh-slides__stage") as HTMLElement;
    expect(stage.getAttribute("aria-live")).toBe("polite");
    expect(stage.querySelector(".sh-sr-only")?.textContent).toBe("1 of 4");
    const first = stage.querySelector(".sh-slides__slide");
    key(container.querySelector(".sh-slides"), "ArrowRight");
    expect(stage.querySelector(".sh-sr-only")?.textContent).toBe("2 of 4");
    expect(stage.querySelector(".sh-slides__slide")).not.toBe(first);
    expect(container.querySelector(".sh-slides__heading")?.textContent).toBe("Your shelves");
    expect(container.querySelector(".sh-slides__actions button")?.textContent).toBe("Skip");
  });

  it("takes the bumpers, the directions and A through the host, with Y's footer text", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onIndexChange = vi.fn();
    const onOptions = vi.fn();
    render(
      withProvider(
        <ShSlides
          count={3}
          index={1}
          onIndexChange={onIndexChange}
          label="Your year"
          positionText="2 of 3"
          onOptions={onOptions}
          optionsLabel="Save picture"
        >
          x
        </ShSlides>,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const props = calls.find((c) =>
      String(c.className).split(" ").includes("sh-slides"),
    ) as Recorded;
    expect(props.focusClassName).toBe("sh-focus");
    expect(props.onOptionsActionDescription).toBe("Save picture");
    expect((props.onButtonDown as Handler)(press(BUTTON_CODES.BUMPER_RIGHT).event)).toBe(true);
    expect((props.onButtonDown as Handler)(press(BUTTON_CODES.BUMPER_LEFT).event)).toBe(true);
    expect((props.onGamepadDirection as Handler)(press(BUTTON_CODES.DIR_RIGHT).event)).toBe(true);
    expect((props.onGamepadDirection as Handler)(press(BUTTON_CODES.DIR_UP).event)).toBe(false);
    (props.onActivate as () => void)();
    expect(onIndexChange.mock.calls).toEqual([[2], [0], [2], [2]]);
    (props.onOptionsButton as () => void)();
    expect(onOptions).toHaveBeenCalledTimes(1);
  });

  it("gives the caller's presses the first say, the slides moving only by what it leaves", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onIndexChange = vi.fn();
    const onPress = vi.fn((p: library.ShPress) => ["BUMPER_LEFT", "DIR_LEFT"].includes(p.button));
    render(
      withProvider(
        <ShSlides
          count={3}
          index={1}
          onIndexChange={onIndexChange}
          label="Your year"
          positionText="2 of 3"
          onPress={onPress}
        >
          x
        </ShSlides>,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const props = calls.find((c) =>
      String(c.className).split(" ").includes("sh-slides"),
    ) as Recorded;
    const down = props.onButtonDown as Handler;
    expect(down(press(BUTTON_CODES.BUMPER_LEFT).event)).toBe(true);
    expect(down(press(BUTTON_CODES.BUMPER_RIGHT).event)).toBe(true);
    expect(down(press(BUTTON_CODES.TRIGGER_LEFT).event)).toBe(false);
    expect(down(press(BUTTON_CODES.DIR_LEFT).event)).toBe(true);
    expect(onPress.mock.calls.map(([p]) => p.button)).toEqual([
      "BUMPER_LEFT",
      "BUMPER_RIGHT",
      "TRIGGER_LEFT",
      "DIR_LEFT",
    ]);
    expect(onIndexChange.mock.calls).toEqual([[2]]);
  });

  it("reaches the top line by up and comes back by down, the slide left as it is", () => {
    const { container } = render(withProvider(<Run />));
    const slides = container.querySelector(".sh-slides") as HTMLElement;
    const skip = container.querySelector(".sh-slides__actions button") as HTMLElement;
    expect(key(slides, "ArrowUp").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(skip);

    const { MockFocusable, calls } = createMockFocusable();
    const moveTo = vi.fn((el: Element) => {
      (el as HTMLElement).focus();
      return true;
    });
    const onIndexChange = vi.fn();
    const host = render(
      withProvider(
        <ShSlides
          count={3}
          index={1}
          onIndexChange={onIndexChange}
          label="Your year"
          positionText="2 of 3"
          actions={<button type="button">Skip</button>}
        >
          x
        </ShSlides>,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES, moveTo } },
      ),
    );
    const props = calls.find((c) =>
      String(c.className).split(" ").includes("sh-slides"),
    ) as Recorded;
    const direction = (code: number) => (props.onGamepadDirection as Handler)(press(code).event);
    expect(direction(BUTTON_CODES.DIR_UP)).toBe(true);
    expect(moveTo).toHaveBeenLastCalledWith(
      host.container.querySelector(".sh-slides__actions button"),
    );
    expect(direction(BUTTON_CODES.DIR_LEFT)).toBe(false);
    expect(direction(BUTTON_CODES.DIR_RIGHT)).toBe(false);
    expect(direction(BUTTON_CODES.DIR_DOWN)).toBe(true);
    expect(moveTo).toHaveBeenLastCalledWith(host.container.querySelector(".sh-slides"));
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it("lets a stop inside take OK and clicks through the host, moving only on its own", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const skip = vi.fn();
    const onIndexChange = vi.fn();
    const { container } = render(
      withProvider(
        <ShSlides
          count={3}
          index={0}
          onIndexChange={onIndexChange}
          label="Your year"
          positionText="1 of 3"
          actions={<ShButton onActivate={skip}>Skip</ShButton>}
        >
          x
        </ShSlides>,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const root = container.querySelector(".sh-slides") as HTMLElement;
    const button = container.querySelector(".sh-slides__actions .sh-btn") as HTMLElement;
    const props = calls.find((c) =>
      String(c.className).split(" ").includes("sh-slides"),
    ) as Recorded;
    const activate = props.onActivate as (evt?: unknown) => void;
    activate({ target: button });
    click(button);
    expect(skip).toHaveBeenCalledTimes(1);
    expect(onIndexChange).not.toHaveBeenCalled();
    activate({ target: root });
    activate();
    expect(onIndexChange.mock.calls).toEqual([[1], [1]]);
  });

  it("leaves the entrance out under reduced motion, the caller's or the system's", () => {
    const { container } = render(withProvider(<Run reduced />));
    expect(container.querySelector(".sh-slides")?.getAttribute("data-sh-motion")).toBe("reduced");
    const base = readCss("base.css");
    expect(base).toMatch(/\.sh-slides__slide \{[^}]*animation: sh-enter var\(--sh-motion-enter\)/);
    expect(base).toMatch(
      /\.sh-slides\[data-sh-motion="reduced"\] \.sh-slides__slide \{ animation: none; \}/,
    );
    expect(base).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none !important/,
    );
  });

  it("draws a figure's number over its label as text, never a stop", () => {
    const { container } = render(
      withProvider(
        <>
          <ShFigure value="214" label="games launched" detail="1 Jan to 30 Nov" size="hero" />
          <ShFigure value="12" label="new games" />
        </>,
      ),
    );
    const [hero, plain] = Array.from(container.querySelectorAll<HTMLElement>(".sh-figure"));
    expect(hero.textContent).toBe("214games launched1 Jan to 30 Nov");
    expect(hero.dataset.shSize).toBe("hero");
    expect(plain.dataset.shSize).toBe("large");
    expect(plain.querySelector(".sh-figure__detail")).toBeNull();
    expect(container.querySelector("[tabindex]")).toBeNull();
    const tokens = readCss("tokens.css");
    expect(tokens).toMatch(/--sh-fs-hero: 72px;[\s\S]*--sh-fs-hero: 52px;/);
  });

  it("previews a picture at its own ratio, bounded by the height it is given", () => {
    const { container } = render(
      withProvider(
        <>
          <ShPicturePreview width={1080} height={1920} maxHeight={320} label="Picture, 9:16">
            <canvas />
          </ShPicturePreview>
          <ShPicturePreview width={1920} height={1080} label="Picture, 16:9">
            <canvas />
          </ShPicturePreview>
        </>,
      ),
    );
    const [tall, wide] = Array.from(container.querySelectorAll<HTMLElement>(".sh-picture-preview"));
    expect(tall.getAttribute("role")).toBe("img");
    expect(tall.getAttribute("aria-label")).toBe("Picture, 9:16");
    expect(tall.style.getPropertyValue("--sh-preview-ratio")).toBe("1080 / 1920");
    expect(tall.style.getPropertyValue("--sh-preview-max-w")).toBe("180px");
    expect(wide.style.getPropertyValue("--sh-preview-max-w")).toBe("100%");
    expect(tall.querySelector("canvas")).not.toBeNull();
  });
});
