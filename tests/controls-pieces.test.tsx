import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ShButton,
  ShButtonSet,
  ShComboRow,
  ShHairline,
  ShLaunchButton,
  ShProvider,
  ShResultRow,
  ShRow,
  ShSection,
  ShSegmented,
  ShSliderRow,
  ShTextBox,
  ShTextField,
  ShTickRow,
  ShToggleRow,
  ShValueRow,
} from "../src";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  pointer,
  press,
  recordListeners,
  render,
  readCss,
  withProvider,
} from "./helpers";

const noop = () => undefined;
type DirectionHandler = (e: ReturnType<typeof press>["event"]) => boolean;
const host = () => {
  const { MockFocusable, calls } = createMockFocusable();
  return { calls, ui: { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } } };
};

function type(field: HTMLInputElement | HTMLTextAreaElement, text: string) {
  act(() => {
    const proto = Object.getPrototypeOf(field);
    Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(field, text);
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("Rows", () => {
  it("marks a row's line weight and a control asked under the label", () => {
    const { container } = render(
      withProvider(
        <>
          <ShRow label="Thin" />
          <ShRow label="Thick" line="thick" />
          <ShRow label="None" line="none" />
          <ShRow label="Below" control="c" controlBelow />
        </>,
      ),
    );
    const [thin, thick, none, below] = Array.from(container.querySelectorAll(".sh-row"));
    expect(thin.hasAttribute("data-sh-line")).toBe(false);
    expect(thick.getAttribute("data-sh-line")).toBe("thick");
    expect(none.getAttribute("data-sh-line")).toBe("none");
    expect(below.getAttribute("data-sh-below")).toBe("true");
    expect(below.querySelector(".sh-row__control")?.textContent).toBe("c");
  });

  it("makes a row's action its only stop, run once per activation", () => {
    const onActivate = vi.fn();
    const { container } = render(
      <ShProvider pluginId="p" surface="qam">
        <ShRow
          label="Reset"
          description="Back to the defaults"
          control="ignored"
          action={{ label: "Reset", onActivate, variant: "danger" }}
        />
        <ShRow label="Locked" action={{ label: "Unlock", onActivate, disabled: true }} />
      </ShProvider>,
    );
    const [row, locked] = Array.from(container.querySelectorAll<HTMLElement>(".sh-row"));
    expect(row.getAttribute("data-sh-action")).toBe("true");
    expect(row.hasAttribute("tabindex")).toBe(false);
    expect(row.hasAttribute("role")).toBe(false);
    expect(row.querySelector(".sh-row__control")).toBeNull();
    const button = row.querySelector(".sh-row__action > button") as HTMLElement;
    expect(button.textContent).toBe("Reset");
    expect(button.getAttribute("data-sh-variant")).toBe("danger");
    click(button);
    click(row.querySelector(".sh-row__label"));
    expect(onActivate).toHaveBeenCalledTimes(1);
    const off = locked.querySelector("button") as HTMLElement;
    expect(off.getAttribute("aria-disabled")).toBe("true");
    click(off);
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it("hands the host a row's action as its only target, focus within the row", () => {
    const { calls, ui } = host();
    const onActivate = vi.fn();
    render(withProvider(<ShRow label="Clear" action={{ label: "Clear", onActivate }} />, ui));
    const targets = calls.filter((c) => c.onActivate);
    expect(targets).toHaveLength(1);
    expect(targets[0].className).toBe("sh-focusable sh-btn");
    const row = calls.find((c) => String(c.className).split(" ").includes("sh-row"));
    expect(row?.focusWithinClassName).toBe("sh-focus-within");
    (targets[0].onActivate as () => void)();
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it("shows a plain value in its own class and a disabled row as a stop", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShValueRow label="Build" value="1794536281" />
          <ShToggleRow label="Off" checked={false} onChange={onActivate} disabled />
        </>,
      ),
    );
    expect(container.querySelector(".sh-row__value")?.textContent).toBe("1794536281");
    const toggle = container.querySelector("[role='switch']") as HTMLElement;
    expect(toggle.getAttribute("aria-disabled")).toBe("true");
    expect(toggle.tabIndex).toBe(0);
    click(toggle);
    expect(onActivate).not.toHaveBeenCalled();
  });

  it("announces a tick row as a checkbox and reports the flipped value once", () => {
    const changes: boolean[] = [];
    function Pick(props: { disabled?: boolean }) {
      const [on, setOn] = useState(false);
      return (
        <ShTickRow
          label="Saturday"
          checked={on}
          disabled={props.disabled}
          onChange={(next) => {
            changes.push(next);
            setOn(next);
          }}
        />
      );
    }
    const { container } = render(
      withProvider(
        <>
          <Pick />
          <Pick disabled />
        </>,
      ),
    );
    const [row, off] = Array.from(container.querySelectorAll<HTMLElement>("[role='checkbox']"));
    expect(row.getAttribute("aria-checked")).toBe("false");
    expect(row.querySelector(".sh-tick")?.getAttribute("data-sh-on")).toBe("false");
    click(row);
    expect(row.getAttribute("aria-checked")).toBe("true");
    expect(row.querySelector(".sh-tick")?.getAttribute("data-sh-on")).toBe("true");
    click(off);
    expect(changes).toEqual([true]);
  });

  it("draws a tick row through a host double with its activation", () => {
    const { calls, ui } = host();
    const onChange = vi.fn();
    render(withProvider(<ShTickRow label="Sunday" checked onChange={onChange} />, ui));
    const row = calls.find((c) => c.role === "checkbox");
    expect(row?.["aria-checked"]).toBe(true);
    (row?.onActivate as () => void)();
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it("draws a result row as one stop: art, title, detail and meta", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShResultRow
            title="Tidewater"
            image="portal.png"
            icon={<i data-icon="" />}
            detail="Played 3 days ago"
            meta="12 h"
            onActivate={onActivate}
          />
          <ShResultRow title="Ember Hollow" image="missing.png" />
        </>,
      ),
    );
    const [row, failing] = Array.from(container.querySelectorAll<HTMLElement>(".sh-result-row"));
    expect(row.getAttribute("role")).toBe("button");
    expect(row.querySelectorAll("[tabindex], button")).toHaveLength(0);
    expect(row.querySelector(".sh-result-row__art")?.getAttribute("aria-hidden")).toBe("true");
    expect(row.querySelector(".sh-art-box")?.getAttribute("data-sh-ratio")).toBe("landscape");
    expect(row.querySelector(".sh-row__label")?.textContent).toBe("Tidewater");
    expect(row.querySelector(".sh-row__label [data-icon]")).not.toBeNull();
    expect(row.querySelector(".sh-row__desc")?.textContent).toBe("Played 3 days ago");
    expect(row.querySelector(".sh-row__meta")?.textContent).toBe("12 h");
    click(row);
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(failing.getAttribute("tabindex")).toBe("0");
    act(() => {
      failing.querySelector("img")?.dispatchEvent(new Event("error"));
    });
    expect(failing.querySelector(".sh-art-box__title")?.textContent).toBe("Ember Hollow");
  });
});

describe("Buttons", () => {
  it("keeps a disabled button a stop that runs nothing", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <ShButton disabled onActivate={onActivate}>
          Save
        </ShButton>,
      ),
    );
    const button = container.querySelector("button") as HTMLElement;
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.hasAttribute("disabled")).toBe(false);
    click(button);
    expect(onActivate).not.toHaveBeenCalled();
  });

  it("shows the ring and the busy text while busy, and runs nothing until it is not", () => {
    const onActivate = vi.fn();
    const { container, rerender } = render(
      withProvider(
        <ShButton busy="Installing" onActivate={onActivate}>
          Install
        </ShButton>,
      ),
    );
    const button = () => container.querySelector("button") as HTMLElement;
    expect(button().getAttribute("aria-busy")).toBe("true");
    expect(button().querySelector(".sh-spinner[aria-hidden='true']")).not.toBeNull();
    expect(button().textContent).toBe("Installing");
    click(button());
    expect(onActivate).not.toHaveBeenCalled();
    rerender(withProvider(<ShButton onActivate={onActivate}>Install</ShButton>));
    expect(button().textContent).toBe("Install");
    expect(button().hasAttribute("aria-busy")).toBe(false);
    click(button());
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it("keeps a busy button a stop through the host", () => {
    const { calls, ui } = host();
    render(withProvider(<ShButton busy="Saving" onActivate={noop} />, ui));
    expect(calls[calls.length - 1].onActivate).toBeTypeOf("function");
  });

  it("draws a launch button in its state, the busy share as a fill", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShLaunchButton
            state="play"
            label="Play"
            icon={<i data-icon="" />}
            onActivate={onActivate}
          />
          <ShLaunchButton state="install" label="Install" onActivate={noop} />
          <ShLaunchButton state="busy" label="Downloading 45 %" progress={45} onActivate={noop} />
          <ShLaunchButton label="Stop" onActivate={noop} />
        </>,
      ),
    );
    const [play, install, busy, other] = Array.from(
      container.querySelectorAll<HTMLElement>(".sh-launch"),
    );
    expect(play.getAttribute("data-sh-state")).toBe("play");
    expect(play.querySelector("[data-icon]")).not.toBeNull();
    expect(install.getAttribute("data-sh-state")).toBe("install");
    expect(busy.style.getPropertyValue("--sh-fill")).toBe("45%");
    expect(busy.querySelector(".sh-launch__fill")).not.toBeNull();
    expect(busy.textContent).toBe("Downloading 45 %");
    expect(other.hasAttribute("data-sh-state")).toBe(false);
    expect(other.querySelector(".sh-launch__fill")).toBeNull();
    click(play);
    expect(onActivate).toHaveBeenCalledTimes(1);
  });
});

describe("Hairlines and button sets", () => {
  it("announces a hairline as a separator with its orientation", () => {
    const { container } = render(
      withProvider(
        <>
          <ShHairline />
          <ShHairline weight="thick" inset />
          <ShHairline vertical />
        </>,
      ),
    );
    const [thin, thick, vertical] = Array.from(container.querySelectorAll(".sh-hairline"));
    expect(thin.getAttribute("role")).toBe("separator");
    expect(thin.getAttribute("aria-orientation")).toBe("horizontal");
    expect(thin.hasAttribute("data-sh-weight")).toBe(false);
    expect(thick.getAttribute("data-sh-weight")).toBe("thick");
    expect(thick.getAttribute("data-sh-inset")).toBe("true");
    expect(vertical.getAttribute("aria-orientation")).toBe("vertical");
  });

  it("lays a button set out as one horizontal group, aligned and spaced as asked", () => {
    const { calls, ui } = host();
    const { container } = render(
      withProvider(
        <>
          <ShButtonSet>
            <ShButton onActivate={noop}>Add</ShButton>
          </ShButtonSet>
          <ShButtonSet align="center" gap="wide" fill>
            <ShButton onActivate={noop}>Cancel</ShButton>
            <ShButton onActivate={noop}>Save</ShButton>
          </ShButtonSet>
        </>,
        ui,
      ),
    );
    const [plain, pair] = Array.from(container.querySelectorAll(".sh-btn-set"));
    expect(plain.hasAttribute("data-sh-align")).toBe(false);
    expect(pair.getAttribute("data-sh-align")).toBe("center");
    expect(pair.getAttribute("data-sh-gap")).toBe("wide");
    expect(pair.getAttribute("data-sh-fill")).toBe("true");
    const groups = calls.filter((c) => String(c.className).includes("sh-btn-set"));
    expect(groups.map((g) => g["flow-children"])).toEqual(["row", "row"]);
  });
});

describe("Segmented", () => {
  it("draws the client's group in a row and a strip of pills in a section's header", () => {
    const options = [
      { value: "a", label: "Day" },
      { value: "b", label: "Week" },
    ];
    const segmented = <ShSegmented ariaLabel="Range" options={options} value="a" onChange={noop} />;
    const { container } = render(
      withProvider(
        <>
          {segmented}
          <ShSection title="Stats" headerControl={segmented} />
        </>,
      ),
    );
    const [alone, strip] = Array.from(container.querySelectorAll(".sh-segmented"));
    expect(alone.closest(".sh-section__header")).toBeNull();
    expect(strip.closest(".sh-section__header")).not.toBeNull();
    expect(strip.querySelectorAll("[role='radio']")).toHaveLength(2);
  });
});

describe("Segmented fit", () => {
  it("keeps each option at least as wide as its text, in every density", () => {
    const base = readCss("base.css");
    expect(base).toMatch(
      /\.sh-segmented__opt \{[^}]*flex: 1 1 0; min-width: max-content;[^}]*white-space: nowrap;/,
    );
    expect(readCss("tokens.css")).toMatch(/--sh-fs-segment: 14px;[\s\S]*--sh-fs-segment: 11px;/);
  });
});

describe("Sliders", () => {
  const marks = [
    { value: 0, label: "Off" },
    { value: 50, label: "Half" },
    { value: 100, label: "Full" },
  ];

  it("draws an icon before the track, and nothing under it when asked", () => {
    const { container } = render(
      withProvider(
        <ShSliderRow
          label="Brightness"
          icon={<i data-icon="" />}
          value={3}
          min={0}
          max={10}
          scale="none"
          onChange={noop}
        />,
      ),
    );
    const main = container.querySelector(".sh-row__main") as HTMLElement;
    expect(Array.from(main.children, (c) => c.className)).toEqual([
      "sh-slider__top",
      "sh-slider__icon",
      "sh-slider__track",
    ]);
    expect(main.querySelector(".sh-slider__icon [data-icon]")).not.toBeNull();
  });

  it("puts mark labels under their stops, the first and last at the track's ends", () => {
    const five = [0, 25, 50, 75, 100].map((value) => ({ value, label: `${value}` }));
    const { container } = render(
      withProvider(
        <>
          <ShSliderRow label="Three" value={50} min={0} max={100} marks={marks} onChange={noop} />
          <ShSliderRow
            label="Five"
            value={0}
            min={0}
            max={100}
            marks={[...five].reverse()}
            onChange={noop}
          />
        </>,
      ),
    );
    const [three, fiveRow] = Array.from(container.querySelectorAll<HTMLElement>(".sh-slider-row"));
    expect(three.getAttribute("data-sh-marks")).toBe("true");
    expect(three.querySelector(".sh-slider__ends")).toBeNull();
    const labels = Array.from(three.querySelectorAll<HTMLElement>(".sh-slider__mark"));
    expect(labels.map((l) => l.textContent)).toEqual(["Off", "Half", "Full"]);
    expect(labels.map((l) => l.style.getPropertyValue("--sh-at"))).toEqual(["0", "0.5", "1"]);
    expect(three.querySelector(".sh-slider__marks")?.getAttribute("aria-hidden")).toBe("true");
    expect(Array.from(fiveRow.querySelectorAll(".sh-slider__mark"), (l) => l.textContent)).toEqual([
      "0",
      "25",
      "50",
      "75",
      "100",
    ]);
  });

  it("moves mark to mark with the keys and passes the press on at either end", () => {
    const { calls, ui } = host();
    const onChange = vi.fn();
    render(
      withProvider(
        <ShSliderRow label="Mode" value={0} min={0} max={100} marks={marks} onChange={onChange} />,
        ui,
      ),
    );
    const handler = calls.find((c) => c.role === "slider")?.onGamepadDirection as DirectionHandler;
    expect(handler(press(BUTTON_CODES.DIR_LEFT).event)).toBe(false);
    expect(handler(press(BUTTON_CODES.DIR_RIGHT).event)).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(50);
    const full = render(
      withProvider(
        <ShSliderRow
          label="Mode"
          value={100}
          min={0}
          max={100}
          marks={marks}
          onChange={onChange}
        />,
      ),
    ).container;
    const slider = full.querySelector("[role='slider']");
    expect(key(slider, "ArrowRight").defaultPrevented).toBe(false);
    key(slider, "ArrowLeft");
    expect(onChange).toHaveBeenLastCalledWith(50);
  });

  it("draws an inline slider as label, track and value on one line, with no ends or marks", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShSliderRow
            label="Logo size"
            value={40}
            min={0}
            max={100}
            step={10}
            layout="inline"
            onChange={onChange}
          />
          <ShSliderRow
            label="Mode"
            value={0}
            min={0}
            max={100}
            marks={marks}
            layout="inline"
            onChange={noop}
          />
        </>,
      ),
    );
    const [plain, marked] = Array.from(container.querySelectorAll(".sh-slider-row"));
    expect(plain.getAttribute("data-sh-layout")).toBe("inline");
    expect(plain.querySelector(".sh-slider__ends, .sh-slider__marks")).toBeNull();
    expect(marked.querySelector(".sh-slider__ends, .sh-slider__marks")).toBeNull();
    expect(marked.hasAttribute("data-sh-marks")).toBe(false);
    expect(plain.querySelector(".sh-slider__value")?.textContent).toBe("40");
    key(plain.querySelector("[role='slider']"), "ArrowRight");
    expect(onChange).toHaveBeenLastCalledWith(50);
  });

  it("snaps a pointer press to the nearest mark", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <ShSliderRow label="Mode" value={0} min={0} max={100} marks={marks} onChange={onChange} />,
      ),
    );
    const track = container.querySelector(".sh-slider__track") as HTMLElement;
    track.getBoundingClientRect = () =>
      ({ left: 0, width: 100, top: 0, height: 6, right: 100, bottom: 6, x: 0, y: 0 }) as DOMRect;
    pointer(track, "pointerdown", { clientX: 62, buttons: 1 });
    expect(onChange).toHaveBeenCalledExactlyOnceWith(50);
    pointer(track, "pointerdown", { clientX: 90, buttons: 1 });
    expect(onChange).toHaveBeenLastCalledWith(100);
  });

  it("shows the value in a box and marks a default value on the track", () => {
    const { container } = render(
      withProvider(
        <ShSliderRow
          label="Scale"
          value={120}
          min={50}
          max={200}
          valueBox
          defaultMark={100}
          formatValue={(v) => `${v}%`}
          onChange={noop}
        />,
      ),
    );
    const box = container.querySelector(".sh-slider__value") as HTMLElement;
    expect(box.classList.contains("sh-slider__box")).toBe(true);
    expect(box.textContent).toBe("120%");
    const mark = container.querySelector(".sh-slider__track .sh-slider__default") as HTMLElement;
    expect(Number(mark.style.getPropertyValue("--sh-at"))).toBeCloseTo(1 / 3);
  });
});

describe("Fields", () => {
  it("draws an inline text field as the box alone, named and sized by the caller", () => {
    const onSubmit = vi.fn();
    function Hours() {
      const [value, setValue] = useState("22:00");
      return (
        <ShTextField
          id="from"
          inline
          label="Quiet from"
          width={80}
          value={value}
          onChange={setValue}
          onSubmit={onSubmit}
        />
      );
    }
    const { container } = render(withProvider(<Hours />));
    expect(container.querySelector(".sh-field, label")).toBeNull();
    const box = container.querySelector(".sh-input") as HTMLElement;
    expect(box.style.width).toBe("80px");
    const input = box.querySelector("input") as HTMLInputElement;
    expect(input.getAttribute("aria-label")).toBe("Quiet from");
    type(input, "23:00");
    key(input, "Enter");
    expect(onSubmit).toHaveBeenCalledWith("23:00");
    click(box);
    expect(document.activeElement).toBe(input);
  });

  it("takes several lines in a text box whose box puts the caret in the text", () => {
    const changes: string[] = [];
    function Notes() {
      const [value, setValue] = useState("");
      return (
        <ShTextBox
          label="Notes"
          placeholder="Write here"
          value={value}
          onChange={(next) => {
            changes.push(next);
            setValue(next);
          }}
        />
      );
    }
    const listeners = recordListeners();
    const { container } = render(withProvider(<Notes />));
    const box = container.querySelector(".sh-textbox") as HTMLElement;
    const text = box.querySelector("textarea") as HTMLTextAreaElement;
    expect(text.getAttribute("aria-label")).toBe("Notes");
    expect(text.rows).toBe(1);
    click(box);
    expect(document.activeElement).toBe(text);
    expect(key(text, "Enter").defaultPrevented).toBe(false);
    type(text, "first");
    type(text, "first\nsecond");
    expect(changes).toEqual(["first", "first\nsecond"]);
    expect(listeners.added).toEqual([]);
    listeners.restore();
  });

  it("makes a text box's box the focus stop through the host", () => {
    const { calls, ui } = host();
    const { container } = render(
      withProvider(<ShTextBox label="Notes" value="" onChange={noop} />, ui),
    );
    const box = calls.find((c) => String(c.className).includes("sh-textbox"));
    expect(box?.tabIndex).toBeUndefined();
    act(() => (box?.onActivate as () => void)());
    expect(document.activeElement).toBe(container.querySelector("textarea"));
  });
});

describe("Combo rows", () => {
  it("shows the marks and keys in order, or the caller's text, and the actions", () => {
    const capture = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShComboRow
            label="Screenshot"
            description="Saved to the library"
            combo={[{ button: "STEAM" }, { key: "F12" }]}
            comboLabel="Steam and F12"
            unsetLabel="None"
            actions={[
              { id: "set", label: "Change", onActivate: capture },
              { id: "clear", label: "Clear", onActivate: noop, disabled: true },
            ]}
          />
          <ShComboRow label="Overlay" combo={[]} unsetLabel="None" actions={[]} />
        </>,
      ),
    );
    const [set, unset] = Array.from(container.querySelectorAll<HTMLElement>(".sh-combo-row"));
    const combo = set.querySelector(".sh-key-combo") as HTMLElement;
    expect(combo.getAttribute("aria-label")).toBe("Steam and F12");
    expect(Array.from(combo.children, (c) => c.getAttribute("class"))).toEqual([
      "sh-mark",
      "sh-key-combo__plus",
      "sh-key",
    ]);
    const buttons = Array.from(set.querySelectorAll<HTMLElement>(".sh-row__after button"));
    expect(buttons.map((b) => b.textContent)).toEqual(["Change", "Clear"]);
    click(buttons[0]);
    click(buttons[1]);
    expect(capture).toHaveBeenCalledTimes(1);
    expect(unset.querySelector(".sh-combo-row__combo")?.textContent).toBe("None");
    expect(unset.querySelector(".sh-key-combo")).toBeNull();
  });

  it("draws an action with an icon as a square button named by its label", () => {
    const { container } = render(
      withProvider(
        <ShComboRow
          label="Screenshot"
          combo={[]}
          unsetLabel="None"
          actions={[{ id: "clear", label: "Clear", icon: <svg />, onActivate: noop }]}
        />,
      ),
    );
    const button = container.querySelector(".sh-row__after button") as HTMLElement;
    expect(button.getAttribute("data-sh-shape")).toBe("square");
    expect(button.getAttribute("aria-label")).toBe("Clear");
    expect(button.textContent).toBe("");
  });
});
