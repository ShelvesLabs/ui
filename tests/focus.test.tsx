import { act, useEffect } from "react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ShActionGroup,
  ShButton,
  ShButtonSet,
  ShComboRow,
  ShConfirm,
  ShFocusable,
  ShItemCard,
  ShModal,
  ShPageShell,
  ShPillTabs,
  ShRow,
  ShSegmented,
  ShShelf,
  ShSidecarTabs,
} from "../src";
import type { HostUiPort, ShPress } from "../src";
import {
  BUTTON_CODES,
  Caught,
  caughtIn,
  click,
  createMockFocusable,
  key,
  press,
  recordListeners,
  render,
  silenced,
  withProvider,
} from "./helpers";
import type { Recorded } from "./helpers";

type DirectionHandler = (e: ReturnType<typeof press>["event"]) => boolean;
type ButtonHandler = (e: ReturnType<typeof press>["event"]) => void;

type Codes = Pick<NonNullable<HostUiPort["focus"]>, "buttonCodes" | "unconfirmedCodes">;

// The buttons a stop reads from the presses of 1 to 14, in order, then its D-pad directions.
function read(codes: Codes) {
  const { MockFocusable, calls } = createMockFocusable();
  const seen: string[] = [];
  const onPress = ({ button }: ShPress) => Boolean(seen.push(button));
  const onDirection = (dir: string) => Boolean(seen.push(dir));
  const stop = <ShFocusable focusable onPress={onPress} onDirection={onDirection} />;
  render(withProvider(stop, { focus: { FocusTarget: MockFocusable, ...codes } }));
  const { onButtonDown, onGamepadDirection } = calls[0] as Record<string, ButtonHandler>;
  Array.from({ length: 14 }, (_, i) => onButtonDown(press(i + 1).event));
  [9, 10, 11, 12].forEach((code) => onGamepadDirection(press(code).event));
  return seen;
}

describe("Focus", () => {
  it("renders a native button that activates on click in the fallback", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(<ShButton onActivate={onActivate}>Check now</ShButton>),
    );
    const button = container.querySelector("button.sh-btn");
    expect(button?.getAttribute("type")).toBe("button");
    expect(button?.classList.contains("sh-focusable")).toBe(true);
    click(button);
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it("keeps a disabled button focusable but inert", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <ShButton disabled onActivate={onActivate}>
          Update
        </ShButton>,
      ),
    );
    const button = container.querySelector("button.sh-btn");
    expect(button?.getAttribute("aria-disabled")).toBe("true");
    expect(button?.hasAttribute("disabled")).toBe(false);
    click(button);
    expect(onActivate).not.toHaveBeenCalled();
  });

  it("makes an actionable row reachable by Tab, active on Enter and Space", () => {
    const onActivate = vi.fn();
    const { container } = render(withProvider(<ShRow label="Sources" onActivate={onActivate} />));
    const row = container.querySelector(".sh-row");
    expect(row?.getAttribute("role")).toBe("button");
    expect(row?.getAttribute("tabindex")).toBe("0");
    key(row, "Enter");
    key(row, " ");
    expect(onActivate).toHaveBeenCalledTimes(2);
  });

  it("renders the host's component with the focus class, no tab index", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(<ShRow label="Sources" onActivate={onActivate} />, {
        focus: { FocusTarget: MockFocusable },
      }),
    );
    const row = container.querySelector(".sh-row");
    expect(row?.getAttribute("data-focus-class")).toBe("sh-focus");
    expect(row?.hasAttribute("tabindex")).toBe(false);
    click(row);
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(calls.length).toBeGreaterThan(0);
  });

  it("keeps the focus class names a theme selects", () => {
    const { MockFocusable, calls } = createMockFocusable();
    render(
      withProvider(
        <>
          <ShRow label="Sources" onActivate={() => undefined} />
          <ShItemCard title="Card" onActivate={() => undefined} />
          <ShButton onActivate={() => undefined}>Go</ShButton>
          <ShFocusable focusWithin flow="horizontal">
            <ShButton onActivate={() => undefined}>In</ShButton>
          </ShFocusable>
        </>,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    expect(new Set(calls.map((c) => c.focusClassName))).toEqual(new Set(["sh-focus"]));
    const within = calls.filter((c) => c.focusWithinClassName).map((c) => c.focusWithinClassName);
    expect(new Set(within)).toEqual(new Set(["sh-focus-within"]));
  });

  it("groups trailing targets and asks for the focus-within class", () => {
    const { MockFocusable } = createMockFocusable();
    const { container } = render(
      withProvider(
        <ShRow
          label="Weather"
          after={<ShButton ariaLabel="Show tab" onActivate={() => undefined} />}
        />,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const row = container.querySelector(".sh-row");
    expect(row?.getAttribute("data-flow")).toBe("row");
    expect(row?.getAttribute("data-layout")).toBe("row");
    expect(row?.getAttribute("data-focus-within-class")).toBe("sh-focus-within");
  });

  it("maps direction codes and consumes only handled presses", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onDirection = vi.fn((dir: string) => dir === "left");
    render(
      withProvider(<ShRow label="Row" focusable onDirection={onDirection} />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      }),
    );
    const handler = calls.find((c) => c.onGamepadDirection)?.onGamepadDirection as DirectionHandler;
    const left = press(BUTTON_CODES.DIR_LEFT);
    expect(handler(left.event)).toBe(true);
    expect(onDirection).toHaveBeenLastCalledWith("left");
    expect(left.stop).toHaveBeenCalledTimes(1);
    const right = press(BUTTON_CODES.DIR_RIGHT);
    expect(handler(right.event)).toBe(false);
    expect(onDirection).toHaveBeenLastCalledWith("right");
    expect(right.stop).not.toHaveBeenCalled();
    const other = press(BUTTON_CODES.BUMPER_LEFT);
    expect(handler(other.event)).toBe(false);
    expect(onDirection).toHaveBeenCalledTimes(2);
  });

  it("takes B and the D-pad from the unconfirmed codes where the confirmed ones have none", () => {
    const all = read({ buttonCodes: BUTTON_CODES });
    expect(all).not.toContain("OTHER");
    expect(all.slice(-4)).toEqual(["up", "down", "left", "right"]);

    const essential = read({ unconfirmedCodes: BUTTON_CODES });
    const moves = ["DIR_UP", "DIR_DOWN", "DIR_LEFT", "DIR_RIGHT"];
    expect(essential.filter((b) => b !== "OTHER")).toEqual(["CANCEL", ...moves, ...all.slice(-4)]);
    expect(essential[1]).toBe("CANCEL");

    expect(read({})).toEqual(Array(14).fill("OTHER"));

    // With both, a confirmed number stays with its button, and an unconfirmed one that it took goes.
    const both = read({
      buttonCodes: { OK: 1, SECONDARY: 2, DIR_UP: 10 },
      unconfirmedCodes: { ...BUTTON_CODES, DIR_UP: 9 },
    });
    expect(both.slice(0, 3)).toEqual(["OK", "SECONDARY", "OTHER"]);
    expect(both.slice(8, 12)).toEqual(["OTHER", "DIR_UP", "DIR_LEFT", "DIR_RIGHT"]);
  });

  it("drops an unconfirmed code the host takes back, with the stop still on screen", async () => {
    const { MockFocusable, calls } = createMockFocusable();
    let tell = () => undefined as void;
    const port = {
      focus: { FocusTarget: MockFocusable, unconfirmedCodes: BUTTON_CODES } as HostUiPort["focus"],
      subscribe: (listener: () => void) => {
        tell = listener;
        return () => undefined;
      },
    };
    const onPress = vi.fn((_: ShPress) => true);
    const onRelease = vi.fn();
    const onDirection = vi.fn(() => true);
    const stop = (
      <ShFocusable focusable upLabel="Up" {...{ onPress, onRelease, onDirection }}>
        x
      </ShFocusable>
    );
    render(withProvider(stop, port));
    const drawn = calls[0] as Record<string, DirectionHandler>;
    // No footer text goes by a number that is not confirmed.
    expect(drawn).not.toHaveProperty("actionDescriptionMap");
    const cancel = press(BUTTON_CODES.CANCEL).event;
    drawn.onButtonDown(cancel);
    expect(onPress.mock.lastCall?.[0].button).toBe("CANCEL");
    expect(drawn.onGamepadDirection(press(BUTTON_CODES.DIR_UP).event)).toBe(true);

    port.focus = { FocusTarget: MockFocusable };
    await act(async () => tell());
    drawn.onButtonDown(cancel);
    expect(onPress.mock.lastCall?.[0].button).toBe("OTHER");
    drawn.onButtonUp(cancel);
    expect(onRelease.mock.lastCall?.[0].button).toBe("OTHER");
    expect(drawn.onGamepadDirection(press(BUTTON_CODES.DIR_UP).event)).toBe(false);
    expect(onDirection).toHaveBeenCalledTimes(1);
  });

  it("holds the asked vertical edges through the client and gives the fallback nothing", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const group = (
      <ShFocusable className="held" flow="vertical" holdEdges={["up"]}>
        <ShButton onActivate={() => {}}>a</ShButton>
      </ShFocusable>
    );
    render(
      withProvider(group, { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } }),
    );
    const held = calls.find((c) => c.className === "held");
    expect((held?.onMoveUp as () => boolean)()).toBe(true);
    expect(held).not.toHaveProperty("onMoveDown");
    expect(calls.find((c) => c.className !== "held")).not.toHaveProperty("onMoveUp");
    const plain = render(withProvider(group)).container.querySelector(".held");
    expect(plain?.getAttributeNames()).toEqual(["class", "role"]);
  });

  it("maps bumper codes to the bumper callback on button down", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onBumper = vi.fn(() => true);
    render(
      withProvider(
        <ShPageShell title="Settings" onBumper={onBumper}>
          x
        </ShPageShell>,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const handler = calls.find((c) => c.onButtonDown)?.onButtonDown as ButtonHandler;
    const left = press(BUTTON_CODES.BUMPER_LEFT);
    handler(left.event);
    expect(onBumper).toHaveBeenLastCalledWith(-1);
    expect(left.stop).toHaveBeenCalledTimes(1);
    const right = press(BUTTON_CODES.BUMPER_RIGHT);
    handler(right.event);
    expect(onBumper).toHaveBeenLastCalledWith(1);
    expect(right.stop).toHaveBeenCalledTimes(1);
    handler(press(BUTTON_CODES.DIR_UP).event);
    expect(onBumper).toHaveBeenCalledTimes(2);
  });

  it("cancels on Escape and consumes only handled arrows in the fallback", () => {
    const onCancel = vi.fn();
    const onDirection = vi.fn((dir: string) => dir === "down");
    const { container } = render(
      withProvider(
        <ShFocusable focusable onCancel={onCancel} onDirection={onDirection}>
          x
        </ShFocusable>,
      ),
    );
    const el = container.querySelector(".sh-focusable, [tabindex]");
    key(el, "Escape");
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(key(el, "ArrowDown").defaultPrevented).toBe(true);
    expect(onDirection).toHaveBeenLastCalledWith("down");
    expect(key(el, "ArrowUp").defaultPrevented).toBe(false);
    expect(onDirection).toHaveBeenLastCalledWith("up");
  });

  it("hands every host press to the press callback, after the bumpers", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const presses: ShPress[] = [];
    const onBumper = vi.fn(() => true);
    render(
      withProvider(
        <ShFocusable
          focusable
          onBumper={onBumper}
          onPress={(p) => (presses.push(p), p.button === "CANCEL")}
        />,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const down = calls[calls.length - 1].onButtonDown as (e: unknown) => boolean;
    const under = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    const b = {
      detail: { button: BUTTON_CODES.CANCEL, event: under },
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
      stopImmediatePropagation: vi.fn(),
    };
    expect(down(b)).toBe(true);
    for (const spy of [b.preventDefault, b.stopPropagation, b.stopImmediatePropagation]) {
      expect(spy).toHaveBeenCalledTimes(1);
    }
    expect(under.preventDefault).toHaveBeenCalledTimes(1);
    expect(under.stopPropagation).toHaveBeenCalledTimes(1);
    const y = press(BUTTON_CODES.OPTIONS);
    (y.event.detail as Record<string, unknown>).is_repeat = true;
    expect(down(y.event)).toBe(false);
    expect(y.stop).not.toHaveBeenCalled();
    down(press(BUTTON_CODES.BUMPER_RIGHT).event);
    expect(onBumper).toHaveBeenCalledWith(1);
    down(press(BUTTON_CODES.SELECT).event);
    down(press(BUTTON_CODES.START).event);
    expect(presses.map((p) => [p.button, p.repeat])).toEqual([
      ["CANCEL", false],
      ["OPTIONS", true],
      ["SELECT", false],
      ["START", false],
    ]);
  });

  it("names the bumpers and triggers in a press when no bumper callback takes them", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const presses: string[] = [];
    render(
      withProvider(<ShFocusable focusable onPress={(p) => (presses.push(p.button), true)} />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      }),
    );
    const down = calls[calls.length - 1].onButtonDown as (e: unknown) => boolean;
    for (const code of [5, 6, 7, 8, 99]) down(press(code).event);
    expect(presses).toEqual([
      "BUMPER_LEFT",
      "BUMPER_RIGHT",
      "TRIGGER_LEFT",
      "TRIGGER_RIGHT",
      "OTHER",
    ]);
  });

  it("hands each host release to the release callback, by name", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const released: string[] = [];
    render(
      withProvider(<ShFocusable focusable onRelease={(p) => released.push(p.button)} />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      }),
    );
    const up = calls[calls.length - 1].onButtonUp as (e: unknown) => void;
    up(press(BUTTON_CODES.SECONDARY).event);
    up(press(BUTTON_CODES.BUMPER_LEFT).event);
    expect(released).toEqual(["SECONDARY", "BUMPER_LEFT"]);
    const plain = createMockFocusable();
    render(
      withProvider(<ShFocusable focusable />, { focus: { FocusTarget: plain.MockFocusable } }),
    );
    expect(plain.calls[plain.calls.length - 1].onButtonUp).toBeUndefined();
  });

  it("gives the press callback its keys alone in the fallback", () => {
    const presses: ShPress[] = [];
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <ShFocusable
          className="t"
          onActivate={onActivate}
          onPress={(p) => (presses.push(p), p.button === "OK")}
        />,
      ),
    );
    const el = container.querySelector(".t");
    expect(key(el, "Enter", { repeat: true }).defaultPrevented).toBe(true);
    expect(key(el, "Escape").defaultPrevented).toBe(false);
    expect(onActivate).not.toHaveBeenCalled();
    click(el);
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(presses.map((p) => [p.button, p.repeat])).toEqual([
      ["OK", true],
      ["CANCEL", false],
    ]);
  });

  it("hands the A callback a press of A, and the host's events through", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onOk = vi.fn();
    const onActivate = vi.fn();
    const onCancel = vi.fn();
    render(
      withProvider(<ShFocusable onOk={onOk} onActivate={onActivate} onCancel={onCancel} />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      }),
    );
    const props = calls[calls.length - 1];
    const evt = { detail: { button: BUTTON_CODES.OK } };
    (props.onOKButton as (e: unknown) => void)(evt);
    (props.onActivate as (e: unknown) => void)(evt);
    (props.onCancelButton as (e: unknown) => void)(evt);
    expect(onOk).toHaveBeenCalledWith({ button: "OK", repeat: false, event: evt });
    expect(onActivate).toHaveBeenCalledWith(evt);
    expect(onCancel).toHaveBeenCalledWith(evt);
  });

  it("gives each plain fallback element its role and tab index, and passes attributes and the reference on", () => {
    const ref = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShFocusable
            as="li"
            className="act"
            onActivate={vi.fn()}
            data-x="1"
            aria-label="Go"
            elementRef={ref}
          />
          <ShFocusable className="read" focusable />
          <ShFocusable className="group" flow="horizontal" />
          <ShFocusable className="named" role="tab" onActivate={vi.fn()} tabIndex={-1} />
          <ShFocusable className="inert" />
        </>,
      ),
    );
    const at = (cls: string) => container.querySelector(`.${cls}`) as HTMLElement;
    expect(at("act").tagName).toBe("LI");
    expect([at("act").getAttribute("role"), at("act").getAttribute("tabindex")]).toEqual([
      "button",
      "0",
    ]);
    expect(at("act").getAttribute("data-x")).toBe("1");
    expect(at("act").getAttribute("aria-label")).toBe("Go");
    expect(ref).toHaveBeenCalledWith(at("act"));
    expect([at("read").getAttribute("role"), at("read").getAttribute("tabindex")]).toEqual([
      null,
      "0",
    ]);
    expect(at("group").getAttribute("role")).toBe("group");
    expect(at("named").getAttribute("role")).toBe("tab");
    expect(at("named").getAttribute("tabindex")).toBe("-1");
    expect(at("inert").hasAttribute("tabindex")).toBe(false);
  });

  it("leaves the keys pressed in a nested button to that button", () => {
    const onActivate = vi.fn();
    const onDirection = vi.fn(() => true);
    const { container } = render(
      withProvider(
        <ShFocusable className="outer" onActivate={onActivate} onDirection={onDirection}>
          <button type="button">inner</button>
        </ShFocusable>,
      ),
    );
    const inner = container.querySelector("button");
    expect(key(inner, "Enter").defaultPrevented).toBe(false);
    expect(key(inner, "ArrowDown").defaultPrevented).toBe(false);
    expect(onActivate).not.toHaveBeenCalled();
    expect(onDirection).not.toHaveBeenCalled();
  });

  it("gives the host its hints, the footer texts and the D-pad texts, and no back text without one", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onSecondary = vi.fn();
    const onOptions = vi.fn();
    render(
      withProvider(
        <>
          <ShFocusable
            onActivate={vi.fn()}
            onSecondary={onSecondary}
            onOptions={onOptions}
            secondaryLabel="Pin"
            optionsLabel="Move"
            menuLabel="Options"
            okLabel="Select"
            cancelLabel="Back"
            upLabel="Up"
            downLabel="Down"
          />
          <ShFocusable onActivate={vi.fn()} okLabel="Open" />
        </>,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const [full, bare] = [calls[calls.length - 2], calls[calls.length - 1]];
    expect(full).toMatchObject({
      onSecondaryButton: onSecondary,
      onOptionsButton: onOptions,
      onSecondaryActionDescription: "Pin",
      onOptionsActionDescription: "Move",
      onMenuActionDescription: "Options",
      onOKActionDescription: "Select",
      onCancelActionDescription: "Back",
      actionDescriptionMap: { [BUTTON_CODES.DIR_UP]: "Up", [BUTTON_CODES.DIR_DOWN]: "Down" },
    });
    expect(bare.onOKActionDescription).toBe("Open");
    expect("onCancelActionDescription" in bare).toBe(false);
    expect("actionDescriptionMap" in bare).toBe(false);
  });

  it("lays every row group out as a row by the client's rule, whatever its own style", () => {
    const { MockFocusable } = createMockFocusable();
    const noop = () => undefined;
    const two = [
      { id: "a", label: "A", icon: <span />, onActivate: noop },
      { id: "b", label: "B", icon: <span />, onActivate: noop },
    ];
    const { container } = render(
      withProvider(
        <>
          <ShSegmented
            ariaLabel="Mode"
            value="a"
            options={two.map((o) => ({ value: o.id, label: o.label }))}
            onChange={noop}
          />
          <ShPillTabs ariaLabel="Tabs" active="a" tabs={two} onChange={noop} />
          <ShActionGroup variant="square" actions={two} />
          <ShConfirm
            title="Sure?"
            confirmLabel="Yes"
            cancelLabel="No"
            onConfirm={noop}
            onCancel={noop}
          />
          <ShModal title="Pick" actions={<ShButton onActivate={noop}>Go</ShButton>} />
          <ShRow label="Row" after={<ShButton ariaLabel="More" onActivate={noop} />} />
          <ShItemCard title="Item" actions={<ShButton ariaLabel="Open" onActivate={noop} />} />
          <ShSidecarTabs backLabel="Back" onBack={noop} tabs={two} active="a" onChange={noop} />
          <ShButtonSet>
            <ShButton onActivate={noop}>Cancel</ShButton>
            <ShButton onActivate={noop}>Save</ShButton>
          </ShButtonSet>
          <ShComboRow
            label="Screenshot"
            combo={[{ button: "STEAM" }, { button: "BUMPER_RIGHT" }]}
            unsetLabel="None"
            actions={[{ id: "set", label: "Change", onActivate: noop }]}
          />
          <ShShelf label="Recent">
            <ShButton onActivate={noop}>One</ShButton>
          </ShShelf>
        </>,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const groups = Array.from(container.querySelectorAll("[data-flow]"));
    expect(groups.length).toBeGreaterThanOrEqual(13);
    expect(groups.map((group) => group.getAttribute("data-layout"))).toEqual(
      groups.map(() => "row"),
    );
  });

  it("consumes a handled press even when the event's stopping methods throw, and adds no listener", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const listeners = recordListeners();
    try {
      render(
        withProvider(<ShFocusable focusable onPress={() => true} onDirection={() => true} />, {
          focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
        }),
      );
      const refuse = () => {
        throw new Error("no");
      };
      const event = (button: number) => ({
        detail: { button, event: { preventDefault: refuse, stopPropagation: refuse } },
        preventDefault: refuse,
        stopPropagation: refuse,
        stopImmediatePropagation: refuse,
      });
      const props = calls[calls.length - 1];
      expect((props.onButtonDown as (e: unknown) => boolean)(event(BUTTON_CODES.CANCEL))).toBe(
        true,
      );
      expect(
        (props.onGamepadDirection as (e: unknown) => boolean)(event(BUTTON_CODES.DIR_UP)),
      ).toBe(true);
      expect(listeners.added).toEqual([]);
    } finally {
      listeners.restore();
    }
  });
});

describe("A focus target that throws", () => {
  const noop = () => undefined;

  // A focus target that throws for a stop of the class "broken".
  const Target = (props: Recorded) => {
    if (String(props.className).includes("broken")) throw new Error("no navigation tree");
    return (
      <div data-target="" className={props.className as string}>
        {props.children as ReactNode}
      </div>
    );
  };

  const panel = (first: string) => (
    <>
      <ShFocusable className={first} onActivate={noop}>
        <input data-field="" defaultValue="typed" />
      </ShFocusable>
      <ShFocusable className="second" onActivate={noop}>
        second
      </ShFocusable>
      <p data-rest="">the rest</p>
    </>
  );

  it("gives its place to the plain stop at the first draw, the rest of the panel staying", () => {
    silenced();
    const reportFailure = vi.fn();
    const { container } = render(
      withProvider(panel("broken"), { focus: { FocusTarget: Target }, reportFailure }),
    );
    const plain = container.querySelector(".broken");
    expect(plain?.hasAttribute("data-target")).toBe(false);
    expect([plain?.getAttribute("role"), plain?.getAttribute("tabindex")]).toEqual(["button", "0"]);
    expect(plain?.querySelector("[data-field]")).not.toBeNull();
    expect(container.querySelector(".second")?.hasAttribute("data-target")).toBe(true);
    expect(container.querySelector("[data-rest]")).not.toBeNull();
    expect(reportFailure.mock.calls).toEqual([["focus.FocusTarget", "Error: no navigation tree"]]);
  });

  it("draws the content anew in the plain stop at an update, moving no focus", () => {
    silenced();
    const focus: Record<string, unknown> = { FocusTarget: Target };
    const reportFailure = vi.fn(() => void delete focus.FocusTarget);
    const ui: HostUiPort = { focus, reportFailure };
    const { container, rerender } = render(withProvider(panel("first"), ui));
    const field = container.querySelector("[data-field]") as HTMLInputElement;
    field.value = "edited";
    field.focus();
    expect(document.activeElement).toBe(field);

    rerender(withProvider(panel("first broken"), ui));
    const plain = container.querySelector(".broken") as HTMLElement;
    const again = plain.querySelector("[data-field]") as HTMLInputElement;
    expect(plain.hasAttribute("data-target")).toBe(false);
    expect(again).not.toBe(field);
    expect(again.value).toBe("typed");
    expect(document.activeElement).toBe(document.body);
    expect(container.querySelector(".second")?.hasAttribute("data-target")).toBe(true);
    plain.focus();
    expect(document.activeElement).toBe(plain);

    // The host holds the target no more: every stop is plain at its next draw, and the one that
    // threw stays as it was drawn.
    rerender(withProvider(panel("first broken"), ui));
    expect(container.querySelector("[data-target]")).toBeNull();
    expect(container.querySelector(".broken")).toBe(plain);
    expect(plain.querySelector("[data-field]")).toBe(again);
    expect(document.activeElement).toBe(plain);
    expect(reportFailure.mock.calls).toEqual([["focus.FocusTarget", "Error: no navigation tree"]]);
  });

  it.each([
    ["while it draws", "draw"],
    ["in an effect", "effect"],
  ])("sends an error a stop's content throws %s on to the caller's boundary", (_, when) => {
    silenced();
    let runs = 0;
    const fail = () => {
      runs += 1;
      throw new Error("the caller's own row");
    };
    const Row = () => {
      useEffect(() => {
        if (when === "effect") fail();
      }, []);
      if (when === "draw") fail();
      return <span />;
    };
    const reportFailure = vi.fn();
    const { container } = render(
      withProvider(
        <Caught>
          <ShFocusable className="outer" flow="vertical">
            <ShFocusable className="inner" onActivate={noop}>
              <Row />
            </ShFocusable>
          </ShFocusable>
        </Caught>,
        { focus: { FocusTarget: Target }, reportFailure },
      ),
    );
    expect(caughtIn(container)).toBe("the caller's own row");
    expect(runs).toBeLessThan(6);
    expect(reportFailure).not.toHaveBeenCalled();
  });
});
