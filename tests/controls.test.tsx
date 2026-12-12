import { act, useState } from "react";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import {
  ShActionGroup,
  ShButton,
  ShChip,
  ShCircleButton,
  ShCount,
  ShDot,
  ShField,
  ShNavRow,
  ShRow,
  ShSearchField,
  ShTextField,
  ShSegmented,
  ShSliderRow,
  ShTag,
  ShToggleRow,
  ShValueRow,
} from "../src";
import type { ShBackProps, ShCircleButtonProps, ShSegmentedOption, ShTagTone } from "../src";
import { ShBadge } from "../src";
import type { ShBadgeProps } from "../src";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  pointer,
  press,
  render,
  withProvider,
} from "./helpers";

const noop = () => undefined;
type DirectionHandler = (e: ReturnType<typeof press>["event"]) => boolean;

type Level = "light" | "standard" | "advanced";
const OPTIONS: ReadonlyArray<ShSegmentedOption<Level>> = [
  { value: "light", label: "Light" },
  { value: "standard", label: "Standard" },
  { value: "advanced", label: "Advanced" },
];

function Segmented(props: {
  onChange?: (v: Level) => void;
  options?: ReadonlyArray<ShSegmentedOption<Level>>;
}) {
  const [value, setValue] = useState<Level>("standard");
  return (
    <ShSegmented
      ariaLabel="Interface level"
      options={props.options ?? OPTIONS}
      value={value}
      onChange={(v) => {
        setValue(v);
        props.onChange?.(v);
      }}
    />
  );
}

const checked = (root: HTMLElement) =>
  Array.from(root.querySelectorAll("[role='radio'][aria-checked='true']")).map(
    (el) => el.textContent,
  );

function Search(props: { onSubmit?: (v: string) => void; initial?: string }) {
  const [value, setValue] = useState(props.initial ?? "");
  return (
    <ShSearchField
      value={value}
      onChange={setValue}
      label="Search toggles"
      placeholder="Search"
      clearLabel="Clear search"
      onSubmit={props.onSubmit}
    />
  );
}

function type(input: HTMLInputElement, text: string) {
  act(() => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("Controls", () => {
  it("marks a row's icon, description, control, level, dim, selected and state", () => {
    const { container } = render(
      withProvider(
        <>
          <ShRow
            label="Plain"
            icon="i"
            description="Note"
            control="c"
            indent={5}
            dim
            selected
            state="warning"
          />
          <ShRow label="Bare" />
        </>,
      ),
    );
    const [full, bare] = Array.from(container.querySelectorAll(".sh-row"));
    expect(full.querySelector(".sh-row__icon")?.textContent).toBe("i");
    expect(full.querySelector(".sh-row__desc")?.textContent).toBe("Note");
    expect(full.querySelector(".sh-row__control")?.textContent).toBe("c");
    expect(full.getAttribute("data-sh-indent")).toBe("3");
    expect(full.getAttribute("data-sh-dim")).toBe("true");
    expect(full.getAttribute("data-sh-selected")).toBe("true");
    expect(full.getAttribute("data-sh-state")).toBe("warning");
    expect(bare.querySelector(".sh-row__icon, .sh-row__desc, .sh-row__control")).toBeNull();
    expect(bare.getAttribute("data-sh-indent")).toBeNull();
  });

  it("shows a value row's value as plain text or as a pill with a caret, and a nav row's meta", () => {
    const { container } = render(
      withProvider(
        <>
          <ShValueRow label="Mode" value="Fast" mono />
          <ShValueRow label="Level" value="High" pill />
          <ShNavRow label="Filters" meta="2 on" />
          <ShNavRow label="Sources" />
        </>,
      ),
    );
    const [plain, pill, withMeta, bare] = Array.from(container.querySelectorAll(".sh-row"));
    expect(plain.querySelector(".sh-mono")?.textContent).toBe("Fast");
    expect(plain.querySelector(".sh-pill")).toBeNull();
    expect(pill.querySelector(".sh-pill")?.textContent).toContain("High");
    expect(pill.querySelector(".sh-pill svg.sh-pill__caret")).not.toBeNull();
    expect(withMeta.querySelector(".sh-row__meta")?.textContent).toBe("2 on");
    expect(withMeta.querySelector(".sh-chevron")).not.toBeNull();
    expect(bare.querySelector(".sh-row__meta")).toBeNull();
    expect(bare.querySelector(".sh-chevron")).not.toBeNull();
  });

  it("draws a nav row's state as a dot before the chevron and its line on top", () => {
    const { container } = render(
      withProvider(
        <ShNavRow
          label="Example"
          meta="4 plugins"
          state="warning"
          stateLabel="Paused"
          line="top"
        />,
      ),
    );
    const row = container.querySelector(".sh-row") as HTMLElement;
    const parts = Array.from(row.querySelector(".sh-row__control")?.children ?? []);
    expect(parts.map((part) => part.getAttribute("class"))).toEqual([
      "sh-row__meta",
      "sh-dot",
      "sh-sr-only",
      "sh-icon sh-chevron",
    ]);
    expect(row.querySelector(".sh-sr-only")?.textContent).toBe("Paused");
    expect(row.getAttribute("data-sh-line")).toBe("top");
  });

  it("draws a button with its variant, shape, icon and a counter above zero", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShButton onActivate={onActivate}>Save</ShButton>
          <ShButton
            onActivate={noop}
            variant="danger"
            shape="wide"
            icon={<i data-icon="" />}
            count={3}
          >
            Delete
          </ShButton>
          <ShButton onActivate={noop} count={0} shape="default" ariaLabel="Alerts" icon="!" />
        </>,
      ),
    );
    const [plain, full, iconOnly] = Array.from(container.querySelectorAll("button"));
    expect(plain.getAttribute("data-sh-variant")).toBe("secondary");
    expect(plain.hasAttribute("data-sh-shape")).toBe(false);
    expect(plain.hasAttribute("title")).toBe(false);
    click(plain);
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(full.getAttribute("data-sh-variant")).toBe("danger");
    expect(full.getAttribute("data-sh-shape")).toBe("wide");
    expect(full.querySelector("[data-icon]")).not.toBeNull();
    expect(full.querySelector(".sh-count")?.textContent).toBe("3");
    expect(iconOnly.getAttribute("aria-label")).toBe("Alerts");
    expect(iconOnly.getAttribute("title")).toBe("Alerts");
    expect(iconOnly.querySelector(".sh-count")).toBeNull();
  });

  it("names a circle button, announces its pressed state, and groups header actions", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShCircleButton
            icon="x"
            label="Hide"
            pressed={false}
            tone="danger"
            onActivate={onActivate}
          />
          <ShActionGroup
            variant="round"
            actions={[
              { id: "a", icon: "a", label: "Alpha", onActivate: noop },
              { id: "b", icon: "b", label: "Beta", onActivate: noop, disabled: true },
            ]}
          />
          <ShActionGroup variant="square" actions={[]} />
          <ShActionGroup variant="square" />
        </>,
      ),
    );
    const button = container.querySelector(".sh-circle-btn") as HTMLElement;
    expect(button.getAttribute("aria-label")).toBe("Hide");
    expect(button.getAttribute("title")).toBe("Hide");
    expect(button.getAttribute("aria-pressed")).toBe("false");
    expect(button.getAttribute("data-sh-tone")).toBe("danger");
    click(button);
    expect(onActivate).toHaveBeenCalledTimes(1);
    const groups = container.querySelectorAll(".sh-btn-group");
    expect(groups).toHaveLength(1);
    expect(
      Array.from(groups[0].querySelectorAll("button"), (b) => b.getAttribute("aria-label")),
    ).toEqual(["Alpha", "Beta"]);
    expect(groups[0].querySelectorAll("button")[1].getAttribute("aria-disabled")).toBe("true");
  });

  it("shows a count's value and name, and a dot's state with its label as hidden text", () => {
    const { container } = render(
      withProvider(
        <>
          <ShCount value={7} tone="accent" label="7 unread" />
          <ShCount value="12" />
          <ShDot state="danger" label="Failing" />
        </>,
      ),
    );
    const [named, bare] = Array.from(container.querySelectorAll(".sh-count"));
    expect(named.textContent).toBe("7");
    expect(named.getAttribute("aria-label")).toBe("7 unread");
    expect(named.getAttribute("data-sh-tone")).toBe("accent");
    expect(bare.textContent).toBe("12");
    expect(bare.hasAttribute("aria-label")).toBe(false);
    const dot = container.querySelector(".sh-dot") as HTMLElement;
    expect(dot.getAttribute("data-sh-state")).toBe("danger");
    expect(dot.getAttribute("title")).toBe("Failing");
    expect(container.querySelector(".sh-sr-only")?.textContent).toBe("Failing");
  });

  it("refuses at type level a back callback or circle button without a label, and an untitled extension badge", () => {
    expectTypeOf<{ onBack: () => void }>().not.toExtend<ShBackProps>();
    expectTypeOf<{ onBack: () => void; backLabel: string }>().toExtend<ShBackProps>();
    expectTypeOf<{ icon: string; onActivate: () => void }>().not.toExtend<ShCircleButtonProps>();
    expectTypeOf<{ kind: "extension"; label: string }>().not.toExtend<ShBadgeProps>();
    expectTypeOf<{ kind: "extension"; label: string; title: string }>().toExtend<ShBadgeProps>();
  });

  it("splits a row with trailing targets into separate focus stops", () => {
    const { container } = render(
      withProvider(
        <ShRow
          label="Example Plugin"
          onActivate={noop}
          after={<ShButton ariaLabel="Show tab" onActivate={noop} />}
        />,
      ),
    );
    const row = container.querySelector(".sh-row");
    expect(row?.getAttribute("role")).toBe("group");
    expect(container.querySelector(".sh-row > .sh-row__main[role='button']")).not.toBeNull();
    expect(container.querySelector(".sh-row > .sh-row__after button")).not.toBeNull();
  });

  it("announces a toggle row as a switch; nested rows show only while on", () => {
    function Parent() {
      const [on, setOn] = useState(false);
      return (
        <ShToggleRow label="Quick search" checked={on} onChange={setOn}>
          <ShToggleRow label="Open virtual keyboard" checked onChange={noop} />
        </ShToggleRow>
      );
    }
    const { container } = render(withProvider(<Parent />));
    const parent = container.querySelector("[role='switch']");
    expect(parent?.getAttribute("aria-checked")).toBe("false");
    expect(container.querySelectorAll("[role='switch']")).toHaveLength(1);
    expect(container.querySelector(".sh-switch")?.getAttribute("aria-hidden")).toBe("true");
    click(parent);
    const switches = container.querySelectorAll("[role='switch']");
    expect(switches).toHaveLength(2);
    expect(switches[0].getAttribute("aria-checked")).toBe("true");
    expect(switches[1].getAttribute("data-sh-indent")).toBe("1");
    expect(container.querySelector(".sh-row-children[role='group']")).not.toBeNull();
    expect(container.querySelector(".sh-switch[data-sh-on='true']")).not.toBeNull();
  });

  it("names a removable chip and removes it on Escape and activation", () => {
    const onRemove = vi.fn();
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShChip label="Game Notes" onRemove={onRemove} removeLabel="Remove filter" />
          <ShChip label="Standard" caret selected onActivate={onActivate} />
        </>,
      ),
    );
    const [removable, plain] = Array.from(container.querySelectorAll("button.sh-chip"));
    expect(removable.getAttribute("aria-label")).toBe("Remove filter");
    expect(removable.querySelector(".sh-chip__remove")).not.toBeNull();
    key(removable, "Escape");
    click(removable);
    expect(onRemove).toHaveBeenCalledTimes(2);
    expect(plain.querySelector(".sh-caret")).not.toBeNull();
    expect(plain.getAttribute("data-sh-selected")).toBe("true");
    expect(plain.hasAttribute("aria-label")).toBe(false);
    click(plain);
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it("gives tags a meaning tone, neutral by default, and a tooltip", () => {
    const tones: ShTagTone[] = ["neutral", "accent", "info", "ok", "warning", "danger"];
    const { container } = render(
      withProvider(
        <>
          {tones.map((tone) => (
            <ShTag key={tone} label={tone} tone={tone} />
          ))}
          <ShTag label="Default" />
          <ShTag label="Titled" tone="ok" title="All good" />
        </>,
      ),
    );
    const tags = Array.from(container.querySelectorAll(".sh-tag"));
    expect(tags.slice(0, 6).map((t) => t.getAttribute("data-sh-tone"))).toEqual(tones);
    expect(tags[6].getAttribute("data-sh-tone")).toBe("neutral");
    expect(tags[7].getAttribute("title")).toBe("All good");
  });

  it("shows the extension's label on its badge and names it in the title", () => {
    const { container } = render(
      withProvider(
        <ShBadge
          kind="extension"
          label="Example"
          title="Handled by the Example format extension"
        />,
      ),
    );
    const badge = container.querySelector(".sh-badge");
    expect(badge?.getAttribute("data-sh-kind")).toBe("extension");
    expect(badge?.textContent).toBe("Example");
    expect(badge?.getAttribute("title")).toBe("Handled by the Example format extension");
  });

  it("renders a labeled radio group with the current value checked", () => {
    const { container } = render(withProvider(<Segmented />));
    expect(container.querySelector("[role='radiogroup']")?.getAttribute("aria-label")).toBe(
      "Interface level",
    );
    expect(checked(container)).toEqual(["Standard"]);
  });

  it("selects on activation and reports the new value once", () => {
    const onChange = vi.fn();
    const { container } = render(withProvider(<Segmented onChange={onChange} />));
    click(container.querySelectorAll("[role='radio']")[2]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("advanced");
    expect(checked(container)).toEqual(["Advanced"]);
    click(container.querySelectorAll("[role='radio']")[2]);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("uses roving tab index and arrows in the fallback, skips disabled", () => {
    const options: ReadonlyArray<ShSegmentedOption<Level>> = [
      OPTIONS[0],
      OPTIONS[1],
      { ...OPTIONS[2], disabled: true },
    ];
    const onChange = vi.fn();
    const { container } = render(withProvider(<Segmented options={options} onChange={onChange} />));
    const radios = container.querySelectorAll("[role='radio']");
    expect(Array.from(radios).map((r) => r.getAttribute("tabindex"))).toEqual(["-1", "0", "-1"]);
    key(radios[1], "ArrowRight");
    expect(onChange).not.toHaveBeenCalled();
    key(radios[1], "ArrowLeft");
    expect(onChange).toHaveBeenCalledWith("light");
    expect(document.activeElement).toBe(container.querySelectorAll("[role='radio']")[0]);
  });

  it("leaves D-pad movement to the host when it provides a focus target", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onChange = vi.fn();
    const { container } = render(
      withProvider(<Segmented onChange={onChange} />, { focus: { FocusTarget: MockFocusable } }),
    );
    const options = calls.filter((c) => c.role === "radio");
    expect(
      options.every((c) => c.onGamepadDirection === undefined && c.tabIndex === undefined),
    ).toBe(true);
    expect(calls.some((c) => c.role === "radiogroup" && c["flow-children"] === "row")).toBe(true);
    click(container.querySelectorAll("[role='radio']")[0]);
    expect(onChange).toHaveBeenCalledWith("light");
  });

  it("announces a slider that steps per arrow key, clamped at the ends", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <ShSliderRow
          label="Logo size"
          value={50}
          min={50}
          max={200}
          step={10}
          onChange={onChange}
        />,
      ),
    );
    const slider = container.querySelector("[role='slider']");
    expect(slider?.getAttribute("aria-valuemin")).toBe("50");
    expect(slider?.getAttribute("aria-valuemax")).toBe("200");
    expect(slider?.getAttribute("aria-valuenow")).toBe("50");
    expect(slider?.getAttribute("aria-valuetext")).toBe("50");
    expect(container.querySelector(".sh-slider__value")?.textContent).toBe("50");
    key(slider, "ArrowLeft");
    expect(onChange).not.toHaveBeenCalled();
    key(slider, "ArrowRight");
    expect(onChange).toHaveBeenCalledWith(60);
  });

  it("reads D-pad codes from the host and passes the press on at the ends", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onChange = vi.fn();
    render(
      withProvider(
        <ShSliderRow
          label="Logo size"
          value={200}
          min={50}
          max={200}
          step={10}
          onChange={onChange}
        />,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const sliderProps = calls.find((c) => c.role === "slider");
    const handler = sliderProps?.onGamepadDirection as DirectionHandler;
    const right = press(BUTTON_CODES.DIR_RIGHT);
    expect(handler(right.event)).toBe(false);
    expect(right.stop).not.toHaveBeenCalled();
    const left = press(BUTTON_CODES.DIR_LEFT);
    expect(handler(left.event)).toBe(true);
    expect(onChange).toHaveBeenCalledWith(190);
    expect(left.stop).toHaveBeenCalledTimes(1);
  });

  it("sets the value from a track press, ignoring moves with no button", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <ShSliderRow label="Size" value={50} min={0} max={100} step={10} onChange={onChange} />,
      ),
    );
    const track = container.querySelector(".sh-slider__track") as HTMLElement;
    track.getBoundingClientRect = () =>
      ({ left: 0, width: 100, top: 0, height: 6, right: 100, bottom: 6, x: 0, y: 0 }) as DOMRect;
    pointer(track, "pointerdown", { clientX: 73, buttons: 1 });
    expect(onChange).toHaveBeenCalledExactlyOnceWith(70);
    pointer(track, "pointermove", { clientX: 20, buttons: 0 });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("links a field's label to its control and the description by id", () => {
    const { container } = render(
      withProvider(
        <ShField label="Name" description="Shown on game pages" htmlFor="name">
          <input id="name" />
        </ShField>,
      ),
    );
    expect(container.querySelector("label")?.getAttribute("for")).toBe("name");
    expect(container.querySelector(".sh-field__desc")?.id).toBe("name-desc");
  });

  it("labels a text field, links its description, submits on Enter and stops focus on its box", () => {
    const onSubmit = vi.fn();
    function Address() {
      const [value, setValue] = useState("");
      return (
        <ShTextField
          id="address"
          label="Address"
          description="An HTTPS address of a catalog"
          type="url"
          value={value}
          onChange={setValue}
          onSubmit={onSubmit}
        />
      );
    }
    const { container } = render(withProvider(<Address />));
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.type).toBe("url");
    expect(container.querySelector("label")?.getAttribute("for")).toBe("address");
    expect(input.getAttribute("aria-describedby")).toBe("address-desc");
    type(input, "https://a.example/c.json");
    key(input, "Enter");
    expect(onSubmit).toHaveBeenCalledWith("https://a.example/c.json");
    const box = container.querySelector(".sh-input") as HTMLElement;
    expect(box.getAttribute("role")).toBe("group");
    click(box);
    expect(document.activeElement).toBe(input);
  });

  it("names the search input, clears only with text, submits on Enter", () => {
    const onSubmit = vi.fn();
    const { container } = render(withProvider(<Search onSubmit={onSubmit} />));
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.type).toBe("search");
    expect(input.getAttribute("aria-label")).toBe("Search toggles");
    expect(input.getAttribute("placeholder")).toBe("Search");
    expect(container.querySelector("button[aria-label='Clear search']")).toBeNull();
    type(input, "logo");
    expect(input.value).toBe("logo");
    key(input, "Enter");
    expect(onSubmit).toHaveBeenCalledWith("logo");
    click(container.querySelector("button[aria-label='Clear search']"));
    expect(input.value).toBe("");
  });

  it("gives the search box no stop of its own: the input's box is the stop and focuses the input", () => {
    const { container } = render(withProvider(<Search />));
    const box = container.querySelector(".sh-search") as HTMLElement;
    const field = container.querySelector(".sh-search__field") as HTMLElement;
    const input = container.querySelector("input") as HTMLInputElement;
    expect(box.hasAttribute("tabindex")).toBe(false);
    expect(field.tabIndex).toBe(-1);
    expect(field.getAttribute("role")).toBe("group");
    click(field);
    expect(document.activeElement).toBe(input);

    const { MockFocusable, calls } = createMockFocusable();
    const host = render(
      withProvider(<Search initial="logo" />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      }),
    );
    const group = calls.find((c) => c.className === "sh-search");
    expect(group?.onActivate).toBeUndefined();
    expect(group?.["flow-children"]).toBe("row");
    const stop = calls.find((c) => c.className === "sh-focusable sh-search__field");
    expect(stop?.tabIndex).toBeUndefined();
    act(() => (stop?.onActivate as () => void)());
    expect(document.activeElement).toBe(host.container.querySelector("input"));
    const row = host.container.querySelector(".sh-search") as HTMLElement;
    expect(
      Array.from(row.children, (c) => c.getAttribute("class")?.replace("sh-focusable ", "")),
    ).toEqual(["sh-icon sh-search__icon", "sh-search__field", "sh-circle-btn"]);
  });

  it("asks the host's keyboard for the input its stop focuses, the search's and a field's", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const show = vi.fn();
    const ui = {
      focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      keyboard: { show },
    };
    const search = render(withProvider(<Search />, ui));
    const stop = calls.find((c) => c.className === "sh-focusable sh-search__field");
    act(() => (stop?.onActivate as () => void)());
    const input = search.container.querySelector("input");
    expect(document.activeElement).toBe(input);
    expect(show.mock.calls).toEqual([[input]]);
    const field = render(
      withProvider(<ShTextField id="name" label="Name" value="" onChange={() => {}} />, ui),
    );
    const box = calls.filter((c) => c.className === "sh-focusable sh-input").pop();
    act(() => (box?.onActivate as () => void)());
    expect(show).toHaveBeenLastCalledWith(field.container.querySelector("input"));
  });

  it("hands the focus back to the input's stop when up or down leaves the typed text", () => {
    const moveTo = vi.fn(() => true);
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(<Search initial="logo" />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES, moveTo },
      }),
    );
    const field = container.querySelector(".sh-search__field");
    const input = container.querySelector("input") as HTMLInputElement;
    const direction = (button: number) => {
      const stops = calls.filter((c) => c.className === "sh-focusable sh-search__field");
      const stop = stops[stops.length - 1];
      const { event } = press(button);
      return (stop?.onGamepadDirection as (e: unknown) => boolean)(event);
    };

    expect(direction(BUTTON_CODES.DIR_DOWN)).toBe(false);
    expect(moveTo).not.toHaveBeenCalled();
    act(() => input.focus());
    expect(direction(BUTTON_CODES.DIR_LEFT)).toBe(false);
    expect(direction(BUTTON_CODES.DIR_RIGHT)).toBe(false);
    expect(moveTo).not.toHaveBeenCalled();
    expect(direction(BUTTON_CODES.DIR_DOWN)).toBe(false);
    expect(moveTo).toHaveBeenCalledExactlyOnceWith(field);
    expect(direction(BUTTON_CODES.DIR_UP)).toBe(false);
    expect(moveTo).toHaveBeenCalledTimes(2);
  });

  it("draws a slider's end marks under the track, with no arrow hint", () => {
    const { container } = render(
      withProvider(
        <ShSliderRow
          label="Frame limit"
          value={60}
          min={10}
          max={60}
          onChange={() => undefined}
          formatValue={(v) => `${v} FPS`}
        />,
      ),
    );
    const main = container.querySelector(".sh-row__main") as HTMLElement;
    expect(Array.from(main.children, (c) => c.className)).toEqual([
      "sh-slider__top",
      "sh-slider__track",
      "sh-slider__ends",
    ]);
    expect(container.querySelector(".sh-slider__top")?.textContent).toBe("Frame limit60 FPS");
    expect(container.querySelector(".sh-slider__ends")?.textContent).toBe("10 FPS60 FPS");
    expect(container.querySelector(".sh-slider__ends")?.getAttribute("aria-hidden")).toBe("true");
    expect(container.textContent).not.toMatch(/[◀▶]/);
  });
});
