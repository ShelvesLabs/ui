import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ShBanner,
  ShButton,
  ShColorChoice,
  ShNumberField,
  ShPageShell,
  ShSliderRow,
  ShStatusLine,
  ShTextField,
  ShTimeField,
} from "../src";
import { readTime } from "../src/controls/number-field";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  press,
  readCss,
  render,
  withProvider,
} from "./helpers";

const type = (input: HTMLInputElement, text: string) =>
  act(() => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    set?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

describe("Number and time fields", () => {
  it("moves a number while it is edited, held between its bounds", () => {
    const onChange = vi.fn();
    const { container, rerender } = render(
      withProvider(
        <ShNumberField
          id="min"
          label="Minimum price"
          value={0}
          min={0}
          max={50}
          step={5}
          unit="$"
          onChange={onChange}
        />,
      ),
    );
    const box = container.querySelector(".sh-stepped");
    expect(container.querySelector(".sh-stepped__unit")?.textContent).toBe("$");
    key(box, "Enter");
    expect(key(box, "ArrowLeft").defaultPrevented).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
    expect(key(box, "ArrowRight").defaultPrevented).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(5);
    rerender(
      withProvider(
        <ShNumberField
          id="min"
          label="Minimum price"
          value={50}
          min={0}
          max={50}
          step={5}
          onChange={onChange}
        />,
      ),
    );
    expect(key(box, "ArrowRight").defaultPrevented).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("reports a typed number held between the bounds, and nothing for text that is no number", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <ShNumberField id="n" label="Copies" value={2} min={1} max={9} onChange={onChange} />,
      ),
    );
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.getAttribute("inputmode")).toBe("decimal");
    type(input, "40");
    key(input, "Enter");
    expect(onChange).toHaveBeenLastCalledWith(9);
    type(input, "lots");
    act(() => input.blur());
    key(input, "Enter");
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(input.value).toBe("2");
  });

  it("moves a time around midnight and reads both forms", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <ShTimeField id="t" label="Quiet from" value={23 * 60 + 50} onChange={onChange} />,
      ),
    );
    expect((container.querySelector("input") as HTMLInputElement).value).toBe("23:50");
    key(container.querySelector(".sh-stepped"), "Enter");
    key(container.querySelector(".sh-stepped"), "ArrowRight");
    expect(onChange).toHaveBeenLastCalledWith(5);
    expect(readTime("7:05 PM")).toBe(19 * 60 + 5);
    expect(readTime("12:00 am")).toBe(0);
    expect(readTime("24:00")).toBeUndefined();
    expect(readTime("13:00 pm")).toBeUndefined();
    render(
      withProvider(
        <ShTimeField id="t2" label="At" value={9 * 60} twelveHour onChange={onChange} />,
      ),
    );
    expect((document.querySelector("#t2") as HTMLInputElement).value).toBe("9:00 AM");
  });

  it("moves on with left and right until A starts editing, and shows the editing", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(<ShTimeField id="t" label="Start" value={9 * 60} onChange={onChange} />),
    );
    const box = container.querySelector(".sh-stepped") as HTMLElement;
    expect(key(box, "ArrowRight").defaultPrevented).toBe(false);
    expect(key(box, "ArrowLeft").defaultPrevented).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    expect(box.dataset.shEditing).toBeUndefined();
    expect(box.querySelector(".sh-stepped__arrow")).toBeNull();
    key(box, "Enter");
    expect(box.dataset.shEditing).toBe("true");
    const sides = Array.from(box.querySelectorAll<HTMLElement>(".sh-stepped__arrow"));
    expect(sides.map((side) => side.dataset.shSide)).toEqual(["start", "end"]);
    expect(key(box, "ArrowRight").defaultPrevented).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(9 * 60 + 15);
    expect(key(box, "ArrowDown").defaultPrevented).toBe(false);
  });

  it("ends the editing by A, by B and when the focus leaves", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShNumberField id="n" label="Copies" value={2} onChange={onChange} />
          <button type="button">Next</button>
        </>,
      ),
    );
    const box = container.querySelector(".sh-stepped") as HTMLElement;
    const editing = () => box.dataset.shEditing === "true";
    key(box, "Enter");
    key(box, "Enter");
    expect(editing()).toBe(false);
    key(box, "Enter");
    key(box, "Escape");
    expect(editing()).toBe(false);
    act(() => box.focus());
    key(box, "Enter");
    act(() => container.querySelector("button")?.focus());
    expect(editing()).toBe(false);
    expect(key(box, "ArrowRight").defaultPrevented).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps B and Escape to itself while it edits, and lets them through otherwise", () => {
    const heard = vi.fn();
    const { container } = render(
      withProvider(<ShNumberField id="n" label="Copies" value={2} onChange={vi.fn()} />),
    );
    const listen = (e: KeyboardEvent) => heard(e.key);
    document.body.addEventListener("keydown", listen);
    const box = container.querySelector(".sh-stepped") as HTMLElement;
    key(box, "Enter");
    key(box, "Escape");
    expect(heard).not.toHaveBeenCalledWith("Escape");
    key(box, "Escape");
    expect(heard).toHaveBeenCalledWith("Escape");
    document.body.removeEventListener("keydown", listen);

    const { MockFocusable, calls } = createMockFocusable();
    render(
      withProvider(<ShNumberField id="m" label="Copies" value={2} onChange={vi.fn()} />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      }),
    );
    const stop = () => calls.filter((c) => String(c.className).includes("sh-stepped")).pop();
    act(() => (stop()?.onActivate as () => void)());
    const { event, stop: stopped } = press(BUTTON_CODES.CANCEL);
    act(() => (stop()?.onCancelButton as (e: unknown) => void)(event));
    expect(stopped).toHaveBeenCalled();
    expect(stop()?.onCancelButton).toBeUndefined();
  });

  it("leaves the editing when the box is turned off, so it comes back out of it", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const ui = { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } };
    const field = (disabled: boolean) =>
      withProvider(
        <ShNumberField id="n" label="Copies" value={2} onChange={vi.fn()} disabled={disabled} />,
        ui,
      );
    const { rerender } = render(field(false));
    const stop = () => calls.filter((c) => String(c.className).includes("sh-stepped")).pop();
    act(() => (stop()?.onActivate as () => void)());
    expect(stop()?.["data-sh-editing"]).toBe("true");
    rerender(field(true));
    rerender(field(false));
    expect(stop()?.["data-sh-editing"]).toBeUndefined();
    const { event, stop: stopped } = press(BUTTON_CODES.DIR_RIGHT);
    act(() => (stop()?.onGamepadDirection as (e: unknown) => void)(event));
    expect(stopped).not.toHaveBeenCalled();
  });

  it("edits by A and types by X through the host's controller", () => {
    const onChange = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    const keyboard = { show: vi.fn() };
    render(
      withProvider(
        <ShNumberField id="n" label="Copies" value={2} typeLabel="Type" onChange={onChange} />,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES }, keyboard },
      ),
    );
    const stop = () => calls.filter((c) => String(c.className).includes("sh-stepped")).pop();
    const send = (handler: string, button: number) => {
      const { event, stop: stopped } = press(button);
      act(() => {
        (stop()?.[handler] as (e: unknown) => void)(event);
      });
      return vi.mocked(stopped).mock.calls.length > 0;
    };
    expect(stop()?.onSecondaryActionDescription).toBe("Type");
    expect(stop()?.onCancelButton).toBeUndefined();
    expect(send("onGamepadDirection", BUTTON_CODES.DIR_RIGHT)).toBe(false);
    act(() => (stop()?.onActivate as () => void)());
    expect(stop()?.["data-sh-editing"]).toBe("true");
    expect(send("onGamepadDirection", BUTTON_CODES.DIR_RIGHT)).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(3);
    act(() => (stop()?.onCancelButton as () => void)());
    expect(stop()?.["data-sh-editing"]).toBeUndefined();
    act(() => (stop()?.onActivate as () => void)());
    act(() => (stop()?.onGamepadBlur as () => void)());
    expect(stop()?.["data-sh-editing"]).toBeUndefined();
    act(() => (stop()?.onSecondaryButton as () => void)());
    expect(keyboard.show).toHaveBeenCalledOnce();
  });

  it("marks the editing in the accent color in either look", () => {
    const base = readCss("base.css");
    expect(base).toMatch(
      /\[data-sh-editing="true"\] \{[^}]*box-shadow: inset 0 0 0 2px var\(--sh-accent\)/,
    );
    expect(base).toMatch(/\.sh-stepped__arrow \{[^}]*color: var\(--sh-accent\)/);
    expect(readCss("tokens.css")).not.toMatch(/sh-stepped/);
  });

  it("keeps a disabled field a stop that takes and reports nothing", () => {
    const onChange = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(
        <>
          <ShNumberField id="d1" label="Copies" value={2} onChange={onChange} disabled />
          <ShTimeField id="d2" label="At" value={60} onChange={onChange} disabled />
          <ShTextField id="d3" label="Name" value="Ana" onChange={onChange} disabled />
        </>,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    for (const input of container.querySelectorAll("input")) expect(input.disabled).toBe(true);
    const boxes = calls.filter((c) => String(c.className).includes("sh-input"));
    expect(boxes.length).toBeGreaterThan(0);
    for (const box of boxes) expect(box.onActivate).toBeUndefined();
    key(container.querySelector(".sh-stepped"), "ArrowRight");
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("Buttons, sliders, banners and status lines", () => {
  it("aligns a button to its start, and runs nothing for the current page", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShButton align="start" onActivate={onActivate}>
            Import from a file
          </ShButton>
          <ShPageShell
            title="Settings"
            onBack={() => undefined}
            backLabel="Back"
            actions={[
              { id: "update", icon: "↑", label: "Update ready", onActivate, highlight: true },
              { id: "settings", icon: "⚙", label: "Settings", onActivate, current: true },
            ]}
          >
            body
          </ShPageShell>
        </>,
      ),
    );
    expect(container.querySelector(".sh-btn")?.getAttribute("data-sh-align")).toBe("start");
    const update = container.querySelector("[aria-label='Update ready']");
    const current = container.querySelector("[aria-label='Settings']");
    expect(update?.getAttribute("data-sh-tone")).toBe("accent");
    expect(current?.getAttribute("aria-current")).toBe("page");
    click(current);
    expect(onActivate).not.toHaveBeenCalled();
  });

  it("sets a slider back to its default by SECONDARY, once, and draws its line", () => {
    const onChange = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    const draw = (value: number) =>
      withProvider(
        <ShSliderRow
          label="Opacity"
          value={value}
          min={0}
          max={100}
          defaultValue={80}
          resetLabel="Reset"
          line="thick"
          onChange={onChange}
        />,
        { focus: { FocusTarget: MockFocusable } },
      );
    const { container, rerender } = render(draw(40));
    expect(container.querySelector(".sh-slider-row")?.getAttribute("data-sh-line")).toBe("thick");
    const slider = () => {
      const sliders = calls.filter((c) => c.role === "slider");
      return sliders[sliders.length - 1] as Record<string, unknown>;
    };
    expect(slider().onSecondaryActionDescription).toBe("Reset");
    act(() => (slider().onSecondaryButton as (e: unknown) => void)({ stopPropagation() {} }));
    expect(onChange).toHaveBeenCalledWith(80);
    rerender(draw(80));
    act(() => (slider().onSecondaryButton as (e: unknown) => void)({ stopPropagation() {} }));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("lays a banner's main action and up to three more in one set", () => {
    const ran: string[] = [];
    const act4 = (name: string) => ({ label: name, onActivate: () => ran.push(name) });
    const { container } = render(
      withProvider(
        <ShBanner
          state="danger"
          title="The Home did not load"
          action={act4("Retry")}
          more={[act4("Safe mode"), act4("Logs"), act4("Report"), act4("Extra")]}
        >
          The shelves were left as they were.
        </ShBanner>,
      ),
    );
    const buttons = container.querySelectorAll(".sh-banner .sh-btn-set .sh-btn");
    expect([...buttons].map((b) => b.textContent)).toEqual([
      "Retry",
      "Safe mode",
      "Logs",
      "Report",
    ]);
    expect(buttons[0]?.getAttribute("data-sh-variant")).toBe("primary");
    expect(buttons[1]?.getAttribute("data-sh-variant")).toBe("secondary");
    click(buttons[2] ?? null);
    expect(ran).toEqual(["Logs"]);
  });

  it("keeps a banner's lone action at its width and a stacked set at the whole width", () => {
    const base = readCss("base.css");
    expect(base).toContain(
      ":where([data-sh-plugin]) .sh-banner .sh-btn { align-self: flex-start; }",
    );
    // More specific than the lone button's rule: it wins whichever copy of the library comes last.
    expect(base).toContain(
      ":where([data-sh-plugin]) .sh-banner .sh-btn-set > .sh-btn { align-self: auto; }",
    );
    expect(base).toMatch(/\.sh-btn-set\[data-sh-stacked="true"\] \{[^}]*align-items: stretch;/);
  });

  it("draws a status line's icon in place of its dot, the state still written", () => {
    const { container } = render(
      withProvider(<ShStatusLine state="ok" label="Synced" icon={<svg data-testid="cloud" />} />),
    );
    expect(container.querySelector(".sh-dot")).toBeNull();
    expect(container.querySelector(".sh-status__icon svg")).not.toBeNull();
    expect(container.textContent).toContain("Synced");
  });
});

describe("Color choice", () => {
  const COLORS = [
    { value: "#1a9fff", name: "Blue" },
    { value: "#59bf40", name: "Green" },
  ];

  it("names each swatch, checks the chosen one and reports another", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <ShColorChoice label="Accent" colors={COLORS} value="#1a9fff" onChange={onChange} />,
      ),
    );
    const swatches = container.querySelectorAll(".sh-swatch");
    expect(container.querySelector("[role='radiogroup']")?.getAttribute("aria-label")).toBe(
      "Accent",
    );
    expect([...swatches].map((s) => s.getAttribute("aria-label"))).toEqual(["Blue", "Green"]);
    expect(swatches[0]?.getAttribute("aria-checked")).toBe("true");
    click(swatches[0] ?? null);
    expect(onChange).not.toHaveBeenCalled();
    click(swatches[1] ?? null);
    expect(onChange).toHaveBeenCalledWith("#59bf40");
  });

  it("reports a custom hex color only when it reads as one", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <ShColorChoice
          label="Accent"
          colors={COLORS}
          value="#1a9fff"
          customLabel="Custom color"
          onChange={onChange}
        />,
      ),
    );
    const input = container.querySelector("input[aria-label='Custom color']") as HTMLInputElement;
    type(input, "blue");
    key(input, "Enter");
    expect(onChange).not.toHaveBeenCalled();
    type(input, "#c0ffee");
    key(input, "Enter");
    expect(onChange).toHaveBeenCalledWith("#c0ffee");
  });
});
