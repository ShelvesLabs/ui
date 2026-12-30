import { readFileSync, readdirSync } from "node:fs";
import { act, cloneElement, useState } from "react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as library from "../src";
import * as entry from "../src/pickers";
import {
  ShColorPicker,
  ShColorRow,
  ShDatePicker,
  ShDateRow,
  ShHelpTip,
  ShRangeRow,
  ShRating,
  ShTagPicker,
} from "../src/pickers";
import { hexOf, hsvOf, readHex } from "../src/pickers/color";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  pointer,
  press,
  readCss,
  recordListeners,
  render,
  withProvider,
} from "./helpers";
import type { Recorded } from "./helpers";

const COLOR_TEXTS = { area: "Color", hue: "Hue", hex: "Hex", swatches: "Swatches", reset: "Undo" };
const ROW_TEXTS = { ...COLOR_TEXTS, done: "Done", cancel: "Cancel" };
const DATE_TEXTS = { previous: "Previous month", next: "Next month", choose: "Choose" };

const type = (input: HTMLInputElement, text: string) =>
  act(() => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    set?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

// A modal stack that hands its close callback to the element it shows, as a host does.
function modalStack() {
  const shown: Array<{ element: ReactElement; open: boolean }> = [];
  const open = (dialog: unknown) => shown.push({ element: dialog as ReactElement, open: true });
  const draw = (at = shown.length - 1) => {
    const item = shown[at];
    const closeModal = () => {
      item.open = false;
    };
    return render(cloneElement(item.element, { closeModal } as Record<string, unknown>)).container;
  };
  return { open, shown, draw, isOpen: (at = shown.length - 1) => shown[at]?.open };
}

const callOf = (calls: Recorded[], className: string) =>
  [...calls].reverse().find((c) =>
    String(c.className ?? "")
      .split(" ")
      .includes(className),
  );

function rect(el: Element, width: number, height: number) {
  vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
    left: 0,
    top: 0,
    width,
    height,
    right: width,
    bottom: height,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
}

afterEach(() => vi.restoreAllMocks());

describe("The pickers entry", () => {
  it("offers its pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual([
      "ShColorPicker",
      "ShColorRow",
      "ShDatePicker",
      "ShDateRow",
      "ShHelpTip",
      "ShRangeRow",
      "ShRating",
      "ShTagPicker",
    ]);
    for (const name of Object.keys(entry)) expect(name in library, name).toBe(false);
  });

  it("schedules nothing and listens on nothing beyond its own elements", () => {
    const listeners = recordListeners();
    const { container } = render(
      withProvider(
        <>
          <ShColorPicker value="#3366cc" onChange={() => {}} texts={COLOR_TEXTS} />
          <ShColorRow
            label="Accent"
            title="Accent"
            value="#3366cc"
            onChange={() => {}}
            texts={ROW_TEXTS}
          />
          <ShDatePicker
            value="2026-11-18"
            today="2026-11-18"
            onChange={() => {}}
            texts={DATE_TEXTS}
          />
          <ShRangeRow
            label="FPS"
            value={[30, 60]}
            min={0}
            max={120}
            onChange={() => {}}
            switchLabel="Other end"
          />
          <ShRating label="Rating" value={3} valueText="3 of 5" onChange={() => {}} />
          <ShHelpTip label="About">Help</ShHelpTip>
        </>,
      ),
    );
    key(container.querySelector(".sh-color-area"), "ArrowRight");
    click(container.querySelector(".sh-row"));
    click(container.querySelector(".sh-help__button"));
    const rules = readCss("base.css")
      .split("\n")
      .filter((line) => /sh-(color|hue|day|date-picker|range|tags|rating|help|picker)/.test(line));
    expect(rules.length).toBeGreaterThan(20);
    for (const line of rules) expect(line).not.toMatch(/animation|transition/);
    for (const file of readdirSync("src/pickers")) {
      const source = readFileSync(`src/pickers/${file}`, "utf8");
      expect(source, file).not.toMatch(/setTimeout|setInterval|requestAnimationFrame|animation/);
    }
    expect(listeners.added).toEqual([]);
    listeners.restore();
  });
});

describe("Color math", () => {
  it("reads short and long hex colors, with or without the hash, and nothing else", () => {
    expect(readHex("#ABC")).toBe("#aabbcc");
    expect(readHex("abc")).toBe("#aabbcc");
    expect(readHex(" #A1B2C3 ")).toBe("#a1b2c3");
    expect(readHex("#abcd")).toBeUndefined();
    expect(readHex("blue")).toBeUndefined();
  });

  it("goes from hex to hue, saturation and brightness and back unchanged", () => {
    for (const hex of [
      "#000000",
      "#ffffff",
      "#808080",
      "#ff0000",
      "#3a7bd5",
      "#c0ffee",
      "#123456",
    ]) {
      expect(hexOf(hsvOf(hex))).toBe(hex);
    }
    expect(hsvOf("#00ff00")).toEqual({ h: 120, s: 100, v: 100 });
  });
});

describe("Color picker", () => {
  const color = (h: number, s: number, v: number) => hexOf({ h, s, v });

  it("draws the area, the hue bar, the preview with the hex field, and the swatches in order", () => {
    const { container } = render(
      withProvider(
        <ShColorPicker
          value="#3366CC"
          onChange={() => {}}
          texts={COLOR_TEXTS}
          swatches={[{ value: "#FF0000", name: "Red" }]}
        />,
      ),
    );
    const parts = [...(container.querySelector(".sh-color-picker")?.children ?? [])];
    expect(parts.map((el) => el.className.split(" ")[0])).toEqual([
      "sh-color-area",
      "sh-hue",
      "sh-color-line",
      "sh-colors",
    ]);
    const area = container.querySelector(".sh-color-area");
    expect(area?.getAttribute("role")).toBe("slider");
    expect(area?.getAttribute("aria-label")).toBe("Color");
    expect(area?.getAttribute("aria-valuetext")).toBe("#3366cc");
    expect(container.querySelector<HTMLInputElement>(".sh-color-line input")?.value).toBe(
      "#3366cc",
    );
    expect(container.querySelector(".sh-swatch")?.getAttribute("aria-label")).toBe("Red");
  });

  it("types the hex value by A, as a box whose value left and right do not move", () => {
    const { container } = render(
      withProvider(<ShColorPicker value="#3366cc" onChange={() => {}} texts={COLOR_TEXTS} />),
    );
    const hex = container.querySelector(".sh-color-line .sh-stepped") as HTMLElement;
    key(hex, "Enter");
    expect(hex.dataset.shEditing).toBeUndefined();
    expect(document.activeElement).toBe(hex.querySelector("input"));
  });

  it("steps saturation and brightness on the area, snapped, and passes a press on at an edge", () => {
    const onChange = vi.fn();
    const start = hsvOf(color(210, 52.3, 50));
    const { container, rerender } = render(
      withProvider(
        <ShColorPicker value={color(210, 52.3, 50)} onChange={onChange} texts={COLOR_TEXTS} />,
      ),
    );
    const area = () => container.querySelector(".sh-color-area");
    expect(key(area(), "ArrowRight").defaultPrevented).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(hexOf({ ...start, s: 55 }));
    key(area(), "ArrowUp");
    expect(onChange).toHaveBeenLastCalledWith(hexOf({ ...start, v: 55 }));

    onChange.mockClear();
    rerender(
      withProvider(
        <ShColorPicker value={color(210, 100, 100)} onChange={onChange} texts={COLOR_TEXTS} />,
      ),
    );
    expect(key(area(), "ArrowRight").defaultPrevented).toBe(false);
    expect(key(area(), "ArrowUp").defaultPrevented).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    expect(key(area(), "ArrowLeft").defaultPrevented).toBe(true);
  });

  it("sets saturation and brightness from the pointer, pressed or dragged with a button", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <ShColorPicker value={color(0, 50, 50)} onChange={onChange} texts={COLOR_TEXTS} />,
      ),
    );
    const area = container.querySelector(".sh-color-area") as HTMLElement;
    rect(area, 200, 100);
    pointer(area, "pointerdown", { clientX: 50, clientY: 25 });
    expect(onChange).toHaveBeenLastCalledWith(color(0, 25, 75));
    onChange.mockClear();
    pointer(area, "pointermove", { clientX: 150, clientY: 50 });
    expect(onChange).not.toHaveBeenCalled();
    pointer(area, "pointermove", { clientX: 150, clientY: 50, buttons: 1 });
    expect(onChange).toHaveBeenLastCalledWith(color(0, 75, 50));
  });

  it("steps the hue, names it in degrees, and passes on at either end", () => {
    const onChange = vi.fn();
    const top = render(
      withProvider(
        <ShColorPicker value={color(358, 80, 80)} onChange={onChange} texts={COLOR_TEXTS} />,
      ),
    );
    expect(top.container.querySelector(".sh-hue")?.getAttribute("aria-valuetext")).toBe("358°");
    expect(key(top.container.querySelector(".sh-hue"), "ArrowRight").defaultPrevented).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(color(360, 80, 80));
    const { container } = render(
      withProvider(
        <ShColorPicker value={color(0, 80, 80)} onChange={onChange} texts={COLOR_TEXTS} />,
      ),
    );
    const hue = () => container.querySelector(".sh-hue");
    expect(key(hue(), "ArrowLeft").defaultPrevented).toBe(false);
    rect(hue() as Element, 360, 12);
    pointer(hue(), "pointerdown", { clientX: 240 });
    expect(onChange).toHaveBeenLastCalledWith(color(240, 80, 80));
  });

  it("keeps its hue and saturation through black while the caller echoes the color", () => {
    function Echo() {
      const [value, setValue] = useState("#00ff00");
      return <ShColorPicker value={value} onChange={setValue} texts={COLOR_TEXTS} step={50} />;
    }
    const { container } = render(withProvider(<Echo />));
    const area = container.querySelector(".sh-color-area");
    key(area, "ArrowDown");
    key(area, "ArrowDown");
    expect(area?.getAttribute("aria-valuetext")).toBe("#000000");
    expect(container.querySelector(".sh-hue")?.getAttribute("aria-valuenow")).toBe("120");
    key(area, "ArrowUp");
    expect(area?.getAttribute("aria-valuetext")).toBe(color(120, 100, 50));
  });

  it("reports a typed hex on Enter or on leaving the field, and drops anything else", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(<ShColorPicker value="#000000" onChange={onChange} texts={COLOR_TEXTS} />),
    );
    const input = container.querySelector(".sh-color-line input") as HTMLInputElement;
    expect(input.getAttribute("aria-label")).toBe("Hex");
    type(input, "#ABC");
    key(input, "Enter");
    expect(onChange).toHaveBeenLastCalledWith("#aabbcc");
    type(input, "c0ffee");
    act(() => input.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    expect(onChange).toHaveBeenLastCalledWith("#c0ffee");
    onChange.mockClear();
    type(input, "blue");
    key(input, "Enter");
    type(input, "#fff");
    key(input, "Escape");
    expect(onChange).not.toHaveBeenCalled();
    expect(input.value).toBe("#000000");
  });

  it("shows the original beside the color and sets it back with SECONDARY and its footer text", () => {
    const onChange = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    const ui = { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } };
    const { container, rerender } = render(
      withProvider(
        <ShColorPicker
          value="#3366cc"
          original="#FF0000"
          onChange={onChange}
          texts={COLOR_TEXTS}
        />,
        ui,
      ),
    );
    expect(container.querySelectorAll(".sh-color-preview > span")).toHaveLength(2);
    const area = callOf(calls, "sh-color-area");
    expect(area?.onSecondaryActionDescription).toBe("Undo");
    act(() => (area?.onSecondaryButton as () => void)());
    expect(onChange).toHaveBeenLastCalledWith("#ff0000");
    expect(callOf(calls, "sh-hue")?.onSecondaryButton).toBeTypeOf("function");

    calls.length = 0;
    rerender(
      withProvider(<ShColorPicker value="#3366cc" onChange={onChange} texts={COLOR_TEXTS} />, ui),
    );
    expect(container.querySelectorAll(".sh-color-preview > span")).toHaveLength(1);
    expect(callOf(calls, "sh-color-area")?.onSecondaryButton).toBeUndefined();
  });

  it("reports a swatch's color in lowercase", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <ShColorPicker
          value="#000000"
          onChange={onChange}
          texts={COLOR_TEXTS}
          swatches={[
            { value: "#FF0000", name: "Red" },
            { value: "#000000", name: "Black" },
          ]}
        />,
      ),
    );
    expect(container.querySelectorAll(".sh-swatch")[1].getAttribute("aria-checked")).toBe("true");
    click(container.querySelector(".sh-swatch"));
    expect(onChange).toHaveBeenCalledWith("#ff0000");
  });
});

describe("Color row", () => {
  const row = (onChange: (v: string) => void) => (
    <ShColorRow
      label="Accent"
      title="Accent color"
      value="#3366CC"
      onChange={onChange}
      texts={ROW_TEXTS}
    />
  );

  it("shows the swatch and the hex at its end and opens a dialog", () => {
    const { container } = render(withProvider(row(() => {})));
    const target = container.querySelector(".sh-row");
    expect(container.querySelector(".sh-pill .sh-color-mark")).not.toBeNull();
    expect(container.querySelector(".sh-pill")?.textContent).toBe("#3366cc");
    expect(target?.getAttribute("aria-haspopup")).toBe("dialog");
  });

  it("reports the color only on done in a dialog of the host's stack", () => {
    const stack = modalStack();
    const onChange = vi.fn();
    const { container } = render(withProvider(row(onChange), { dialogs: { open: stack.open } }));
    click(container.querySelector(".sh-row"));
    expect(stack.shown).toHaveLength(1);
    let drawn = stack.draw();
    expect(drawn.querySelector(".sh-modal__title")?.textContent).toBe("Accent color");
    key(drawn.querySelector(".sh-color-area"), "ArrowLeft");
    expect(onChange).not.toHaveBeenCalled();
    const [cancel, done] = drawn.querySelectorAll(".sh-modal__actions .sh-btn");
    click(done);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(stack.isOpen()).toBe(false);

    click(container.querySelector(".sh-row"));
    drawn = stack.draw();
    key(drawn.querySelector(".sh-color-area"), "ArrowLeft");
    click(drawn.querySelectorAll(".sh-modal__actions .sh-btn")[0]);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(stack.isOpen()).toBe(false);
    expect(cancel.textContent).toBe("Cancel");
  });

  it("takes START as done in the dialog, through the host's focus target", () => {
    const stack = modalStack();
    const onChange = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    const ui = {
      focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      dialogs: { open: stack.open },
    };
    const { container } = render(withProvider(row(onChange), ui));
    click(container.querySelector(".sh-row"));
    const drawn = stack.draw();
    key(drawn.querySelector(".sh-color-area"), "ArrowLeft");
    act(() => {
      (callOf(calls, "sh-color-area")?.onGamepadDirection as (e: unknown) => void)(
        press(BUTTON_CODES.DIR_LEFT).event,
      );
    });
    const modal = callOf(calls, "sh-modal");
    expect(modal?.onMenuActionDescription).toBe("Done");
    act(() => {
      (modal?.onButtonDown as (e: unknown) => void)(press(BUTTON_CODES.START).event);
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(stack.isOpen()).toBe(false);
  });

  it("opens in place without a modal stack, takes the focus and gives it back on close", () => {
    const onChange = vi.fn();
    const { container } = render(withProvider(row(onChange)));
    const target = container.querySelector(".sh-row") as HTMLElement;
    click(target);
    const area = container.querySelector(".sh-picker-place .sh-color-area");
    expect(document.activeElement).toBe(area);
    expect(target.getAttribute("aria-expanded")).toBe("true");
    key(area, "Escape");
    expect(container.querySelector(".sh-picker-place")).toBeNull();
    expect(document.activeElement).toBe(target);
    expect(onChange).not.toHaveBeenCalled();

    click(target);
    key(container.querySelector(".sh-color-area"), "ArrowLeft");
    click(container.querySelectorAll(".sh-picker-place .sh-btn")[1]);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(container.querySelector(".sh-picker-place")).toBeNull();
  });
});

describe("Date picker", () => {
  const picker = (extra: Partial<Parameters<typeof ShDatePicker>[0]> = {}) => (
    <ShDatePicker
      value="2026-11-18"
      today="2026-11-20"
      locale="en-US"
      onChange={() => {}}
      texts={DATE_TEXTS}
      {...extra}
    />
  );
  const days = (c: Element) => c.querySelector(".sh-days") as HTMLElement;
  const cursor = (c: Element) => c.querySelector(".sh-day[data-sh-cursor]");

  it("lays the month's weeks from Monday, or from the caller's first weekday", () => {
    const { container, rerender } = render(withProvider(picker()));
    expect(container.querySelector(".sh-date-picker__month")?.textContent).toBe("November 2026");
    const names = () =>
      [...container.querySelectorAll(".sh-days__names > *")].map((n) => n.textContent);
    expect(names()[0]).toBe("Mon");
    const firstWeek = container.querySelectorAll(".sh-days__week")[1];
    expect(firstWeek.querySelectorAll(".sh-day")).toHaveLength(1);
    rerender(withProvider(picker({ firstDay: 0 })));
    expect(names()[0]).toBe("Sun");
    expect(
      container.querySelectorAll(".sh-days__week")[1].querySelectorAll(".sh-day"),
    ).toHaveLength(7);
  });

  it("names the month and the days in the caller's language", () => {
    const { container } = render(withProvider(picker({ locale: "pt-BR" })));
    expect(container.querySelector(".sh-date-picker__month")?.textContent).toMatch(/novembro/);
    expect(cursor(container)?.getAttribute("aria-label")).toMatch(/18 de novembro de 2026/);
  });

  it("moves the cursor by day across months, by week inside the month, and passes on past it", () => {
    const { container } = render(withProvider(picker({ value: "2026-11-30" })));
    expect(key(days(container), "ArrowRight").defaultPrevented).toBe(true);
    expect(container.querySelector(".sh-date-picker__month")?.textContent).toBe("December 2026");
    expect(cursor(container)?.textContent).toBe("1");
    expect(key(days(container), "ArrowUp").defaultPrevented).toBe(false);
    key(days(container), "ArrowDown");
    expect(cursor(container)?.textContent).toBe("8");
    key(days(container), "ArrowUp");
    expect(cursor(container)?.textContent).toBe("1");
  });

  it("moves a month with the bumpers, with their footer texts", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const ui = { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } };
    const { container } = render(withProvider(picker({ value: "2026-01-31" }), ui));
    const grid = callOf(calls, "sh-days");
    expect(grid?.actionDescriptionMap).toEqual({
      [BUTTON_CODES.BUMPER_LEFT]: "Previous month",
      [BUTTON_CODES.BUMPER_RIGHT]: "Next month",
    });
    expect(grid?.onOKActionDescription).toBe("Choose");
    act(() => {
      (callOf(calls, "sh-days")?.onButtonDown as (e: unknown) => void)(
        press(BUTTON_CODES.BUMPER_RIGHT).event,
      );
    });
    expect(container.querySelector(".sh-date-picker__month")?.textContent).toBe("February 2026");
    expect(cursor(container)?.textContent).toBe("28");
  });

  it("chooses the cursor's day with A, and any day with the pointer", () => {
    const onChange = vi.fn();
    const { container } = render(withProvider(picker({ onChange })));
    key(days(container), "ArrowRight");
    key(days(container), "Enter");
    expect(onChange).toHaveBeenLastCalledWith("2026-11-19");
    click([...container.querySelectorAll(".sh-day")].find((d) => d.textContent === "3") ?? null);
    expect(onChange).toHaveBeenLastCalledWith("2026-11-03");
    expect(onChange).toHaveBeenCalledTimes(2);
    click(container.querySelectorAll(".sh-date-picker__head .sh-btn")[1]);
    expect(container.querySelector(".sh-date-picker__month")?.textContent).toBe("December 2026");
  });

  it("fades the days past the limits and never reaches them", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(picker({ value: "2026-11-10", min: "2026-11-10", max: "2026-11-30", onChange })),
    );
    const nine = [...container.querySelectorAll(".sh-day")].find((d) => d.textContent === "9");
    expect(nine?.getAttribute("aria-disabled")).toBe("true");
    click(nine ?? null);
    expect(onChange).not.toHaveBeenCalled();
    expect(key(days(container), "ArrowLeft").defaultPrevented).toBe(false);
    const [previous, next] = container.querySelectorAll(".sh-date-picker__head .sh-btn");
    expect(previous.getAttribute("aria-disabled")).toBe("true");
    expect(next.getAttribute("aria-disabled")).toBe("true");
  });

  it("marks today, the chosen day and the cursor, and names each day", () => {
    const { container } = render(withProvider(picker()));
    const grid = days(container);
    expect(grid.getAttribute("role")).toBe("grid");
    expect(container.querySelector(".sh-day[aria-current='date']")?.textContent).toBe("20");
    expect(container.querySelector(".sh-day[aria-selected='true']")?.textContent).toBe("18");
    expect(grid.getAttribute("aria-activedescendant")).toBe(cursor(container)?.id);
    expect(cursor(container)?.getAttribute("aria-label")).toBe("Wednesday, November 18, 2026");
  });
});

describe("Date row", () => {
  const row = (extra: Partial<Parameters<typeof ShDateRow>[0]> = {}) => (
    <ShDateRow
      label="Since"
      title="Since when"
      value="2026-11-18"
      locale="en-US"
      onChange={() => {}}
      texts={{ ...DATE_TEXTS, none: "Any time", cancel: "Cancel", clear: "Clear" }}
      {...extra}
    />
  );

  it("shows the date in its medium form, or the text for no date", () => {
    const { container, rerender } = render(withProvider(row()));
    expect(container.querySelector(".sh-pill")?.textContent).toBe("Nov 18, 2026");
    rerender(withProvider(row({ value: undefined })));
    expect(container.querySelector(".sh-pill")?.textContent).toBe("Any time");
  });

  it("reports a day chosen in the dialog and closes it", () => {
    const stack = modalStack();
    const onChange = vi.fn();
    const { container } = render(
      withProvider(row({ onChange }), { dialogs: { open: stack.open } }),
    );
    click(container.querySelector(".sh-row"));
    const drawn = stack.draw();
    key(drawn.querySelector(".sh-days"), "ArrowLeft");
    key(drawn.querySelector(".sh-days"), "Enter");
    expect(onChange).toHaveBeenCalledWith("2026-11-17");
    expect(stack.isOpen()).toBe(false);
  });

  it("opens in place without a modal stack and closes on a choice", () => {
    const onChange = vi.fn();
    const { container } = render(withProvider(row({ onChange })));
    const target = container.querySelector(".sh-row") as HTMLElement;
    click(target);
    expect(document.activeElement).toBe(container.querySelector(".sh-days"));
    key(container.querySelector(".sh-days"), "Enter");
    expect(onChange).toHaveBeenCalledWith("2026-11-18");
    expect(container.querySelector(".sh-picker-place")).toBeNull();
    expect(document.activeElement).toBe(target);
  });

  it("clears the date with SECONDARY and its footer text", () => {
    const onClear = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    render(withProvider(row({ onClear }), { focus: { FocusTarget: MockFocusable } }));
    const target = callOf(calls, "sh-row");
    expect(target?.onSecondaryActionDescription).toBe("Clear");
    act(() => (target?.onSecondaryButton as () => void)());
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});

describe("Range row", () => {
  function Range(p: { start: [number, number]; onChange?: (v: [number, number]) => void }) {
    const [value, setValue] = useState(p.start);
    return (
      <ShRangeRow
        label="Frame rate"
        value={value}
        min={0}
        max={120}
        step={10}
        formatValue={(v) => `${v} fps`}
        switchLabel="Other end"
        onChange={(next) => {
          setValue(next);
          p.onChange?.(next);
        }}
      />
    );
  }
  const main = (c: Element) => c.querySelector(".sh-row__main") as HTMLElement;

  it("moves the active end, switches it with A, and reads both ends", () => {
    const onChange = vi.fn();
    const { container } = render(withProvider(<Range start={[20, 60]} onChange={onChange} />));
    expect(main(container).getAttribute("aria-valuetext")).toBe("20 fps – 60 fps");
    expect(container.querySelectorAll(".sh-slider__thumb")).toHaveLength(2);
    key(main(container), "ArrowRight");
    expect(onChange).toHaveBeenLastCalledWith([30, 60]);
    key(main(container), "Enter");
    key(main(container), "ArrowRight");
    expect(onChange).toHaveBeenLastCalledWith([30, 70]);
    expect(container.querySelector(".sh-slider__thumb[data-sh-active]")).toBe(
      container.querySelectorAll(".sh-slider__thumb")[1],
    );
  });

  it("stops an end at the other and passes the press on", () => {
    const onChange = vi.fn();
    const { container } = render(withProvider(<Range start={[40, 40]} onChange={onChange} />));
    expect(key(main(container), "ArrowRight").defaultPrevented).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    expect(key(main(container), "ArrowLeft").defaultPrevented).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith([30, 40]);
  });

  it("names A's footer text", () => {
    const { MockFocusable, calls } = createMockFocusable();
    render(withProvider(<Range start={[0, 120]} />, { focus: { FocusTarget: MockFocusable } }));
    expect(callOf(calls, "sh-row__main")?.onOKActionDescription).toBe("Other end");
  });

  it("moves the nearer end to the pointer", () => {
    const onChange = vi.fn();
    const { container } = render(withProvider(<Range start={[20, 60]} onChange={onChange} />));
    const track = container.querySelector(".sh-slider__track") as HTMLElement;
    rect(track, 120, 6);
    pointer(track, "pointerdown", { clientX: 90 });
    expect(onChange).toHaveBeenLastCalledWith([20, 90]);
    pointer(track, "pointerdown", { clientX: 10 });
    expect(onChange).toHaveBeenLastCalledWith([10, 90]);
  });
});

describe("Tag picker", () => {
  const OPTIONS = [
    { value: "racing", label: "Racing" },
    { value: "puzzle", label: "Puzzle" },
    { value: "rpg", label: "RPG" },
  ];
  const TEXTS = { add: "Add genre", remove: (label: string) => `Remove ${label}`, done: "Done" };
  function Tags(p: { start: string[]; max?: number; onChange?: (v: string[]) => void }) {
    const [value, setValue] = useState(p.start);
    return (
      <ShTagPicker
        label="Genres"
        options={OPTIONS}
        value={value}
        max={p.max}
        texts={TEXTS}
        onChange={(next) => {
          setValue(next);
          p.onChange?.(next);
        }}
      />
    );
  }

  it("draws the chosen items in their order and removes one by A or by B", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(<Tags start={["rpg", "racing"]} onChange={onChange} />),
    );
    const chips = () => [...container.querySelectorAll(".sh-tags .sh-chip:not(.sh-tags__add)")];
    expect(chips().map((c) => c.textContent)).toEqual(["RPG✕", "Racing✕"]);
    expect(chips()[0].getAttribute("aria-label")).toBe("Remove RPG");
    click(chips()[0]);
    expect(onChange).toHaveBeenLastCalledWith(["racing"]);
    key(chips()[0], "Escape");
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("offers the add chip only while options are left and under the maximum", () => {
    const { container, unmount } = render(
      withProvider(<Tags start={["racing", "puzzle", "rpg"]} />),
    );
    expect(container.querySelector(".sh-tags__add")).toBeNull();
    unmount();
    const capped = render(withProvider(<Tags start={["racing"]} max={1} />)).container;
    expect(capped.querySelector(".sh-tags__add")).toBeNull();
    const open = render(withProvider(<Tags start={["racing"]} max={2} />)).container;
    expect(open.querySelector(".sh-tags__add")?.textContent).toBe("Add genre");
  });

  it("ticks every option in place, reports each tick, disables the rest at the maximum", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(<Tags start={["racing"]} max={2} onChange={onChange} />),
    );
    const add = container.querySelector(".sh-tags__add") as HTMLElement;
    click(add);
    const rows = () => [...container.querySelectorAll(".sh-tag-list .sh-row")];
    expect(rows().map((r) => r.getAttribute("aria-checked"))).toEqual(["true", "false", "false"]);
    expect(document.activeElement).toBe(rows()[0]);
    click(rows()[1]);
    expect(onChange).toHaveBeenLastCalledWith(["racing", "puzzle"]);
    expect(rows()[2].getAttribute("aria-disabled")).toBe("true");
    expect(container.querySelector(".sh-picker-place")).not.toBeNull();
    click(container.querySelector(".sh-picker-place .sh-btn"));
    expect(container.querySelector(".sh-picker-place")).toBeNull();
  });

  it("ticks in a dialog of the host's stack, each tick reported at once", () => {
    const stack = modalStack();
    const onChange = vi.fn();
    const { container } = render(
      withProvider(<Tags start={[]} onChange={onChange} />, { dialogs: { open: stack.open } }),
    );
    click(container.querySelector(".sh-tags__add"));
    const drawn = stack.draw();
    expect(drawn.querySelector(".sh-modal__title")?.textContent).toBe("Genres");
    click(drawn.querySelectorAll(".sh-row")[2]);
    expect(onChange).toHaveBeenLastCalledWith(["rpg"]);
    click(drawn.querySelectorAll(".sh-row")[0]);
    expect(onChange).toHaveBeenLastCalledWith(["rpg", "racing"]);
    click(drawn.querySelector(".sh-modal__actions .sh-btn"));
    expect(stack.isOpen()).toBe(false);
  });
});

describe("Rating", () => {
  it("fills the marks to the value and changes it by one, passing on at either end", () => {
    const onChange = vi.fn();
    const { container, rerender } = render(
      withProvider(<ShRating label="Rating" value={3} valueText="3 of 5" onChange={onChange} />),
    );
    const stop = () => container.querySelector(".sh-rating");
    expect(container.querySelectorAll(".sh-rating__mark[data-sh-on]")).toHaveLength(3);
    expect(stop()?.getAttribute("role")).toBe("slider");
    expect(stop()?.getAttribute("aria-valuetext")).toBe("3 of 5");
    key(stop(), "ArrowRight");
    expect(onChange).toHaveBeenLastCalledWith(4);
    rerender(
      withProvider(<ShRating label="Rating" value={5} valueText="5 of 5" onChange={onChange} />),
    );
    expect(key(stop(), "ArrowRight").defaultPrevented).toBe(false);
    rerender(
      withProvider(<ShRating label="Rating" value={0} valueText="None" onChange={onChange} />),
    );
    expect(key(stop(), "ArrowLeft").defaultPrevented).toBe(false);
    pointer(container.querySelectorAll(".sh-rating__mark")[1], "click");
    expect(onChange).toHaveBeenLastCalledWith(2);
  });

  it("is an image named by its value text when read-only", () => {
    const { container } = render(
      withProvider(<ShRating label="Rating" value={4} valueText="4 of 5" />),
    );
    const rating = container.querySelector(".sh-rating");
    expect(rating?.getAttribute("role")).toBe("img");
    expect(rating?.getAttribute("aria-label")).toBe("4 of 5");
    expect(rating?.hasAttribute("tabindex")).toBe(false);
  });
});

describe("Help tip", () => {
  it("opens and closes its balloon, B closing it, and describes the button while open", () => {
    const { container } = render(
      withProvider(<ShHelpTip label="About sync">Syncs every hour.</ShHelpTip>),
    );
    const button = container.querySelector(".sh-help__button") as HTMLElement;
    expect(button.getAttribute("aria-label")).toBe("About sync");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    click(button);
    const balloon = container.querySelector(".sh-help__balloon");
    expect(balloon?.textContent).toBe("Syncs every hour.");
    expect(button.getAttribute("aria-describedby")).toBe(balloon?.id);
    click(button);
    expect(container.querySelector(".sh-help__balloon")).toBeNull();
    click(button);
    key(button, "Escape");
    expect(container.querySelector(".sh-help__balloon")).toBeNull();
    expect(button.hasAttribute("aria-describedby")).toBe(false);
  });
});
