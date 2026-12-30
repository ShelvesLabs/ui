import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ShActionMenu,
  ShButton,
  ShDropdownBox,
  ShDropdownChip,
  ShDeclaredSettings,
  ShDropdownRow,
  useShActionMenu,
  useShChoice,
} from "../src";
import type { HostUiPort, ShMenuAction, ShSettingsPort } from "../src";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  press,
  recordListeners,
  render,
  withProvider,
} from "./helpers";
import type { Recorded } from "./helpers";

const OPTIONS = [
  { value: "auto", label: "Auto · 1–5" },
  { value: "3", label: "3" },
  { value: "5", label: "5" },
  { value: "8", label: "8", disabled: true },
];

function Row(props: { onChange?: (v: string) => void }) {
  const [value, setValue] = useState("auto");
  return (
    <ShDropdownRow
      label="Notes per game"
      options={OPTIONS}
      value={value}
      menuTitle="Notes per game"
      onChange={(v) => {
        setValue(v);
        props.onChange?.(v);
      }}
    />
  );
}

function Trigger(props: { onChange: (v: string) => void }) {
  const choice = useShChoice({
    options: OPTIONS,
    value: "auto",
    onChange: props.onChange,
    menuTitle: "Notes per game",
  });
  return (
    <>
      <button aria-expanded={choice.expanded} onClick={choice.open}>
        open
      </button>
      {choice.list}
    </>
  );
}

describe("Choice", () => {
  it("shows the label in a box with an arrow and opens an inline list without a menu", () => {
    const { container } = render(withProvider(<Row />));
    const row = container.querySelector(".sh-row");
    expect(container.querySelector(".sh-pill")?.textContent).toBe("Auto · 1–5");
    expect(
      container.querySelector(".sh-pill svg.sh-pill__caret")?.getAttribute("aria-hidden"),
    ).toBe("true");
    expect(row?.getAttribute("aria-haspopup")).toBe("listbox");
    expect(row?.getAttribute("aria-expanded")).toBe("false");
    click(row);
    expect(row?.getAttribute("aria-expanded")).toBe("true");
    const list = container.querySelector("[role='listbox']");
    expect(list?.getAttribute("aria-label")).toBe("Notes per game");
    expect(
      container.querySelector("[role='option'][aria-selected='true'] .sh-choice__check")
        ?.textContent,
    ).toBe("✓");
  });

  it("selects an option, closes the list, and ignores disabled ones", () => {
    const onChange = vi.fn();
    const { container } = render(withProvider(<Row onChange={onChange} />));
    click(container.querySelector(".sh-row"));
    expect(container.querySelectorAll("[role='option']")[3].getAttribute("aria-disabled")).toBe(
      "true",
    );
    click(container.querySelectorAll("[role='option']")[3]);
    expect(onChange).not.toHaveBeenCalled();
    click(container.querySelectorAll("[role='option']")[2]);
    expect(onChange).toHaveBeenCalledWith("5");
    expect(container.querySelector("[role='listbox']")).toBeNull();
    expect(container.querySelector(".sh-pill")?.textContent).toBe("5");
  });

  it("closes the inline list with B / Escape", () => {
    const { container } = render(withProvider(<Row />));
    click(container.querySelector(".sh-row"));
    key(container.querySelector("[role='option']"), "Escape");
    expect(container.querySelector("[role='listbox']")).toBeNull();
  });

  it("moves focus into its own list on opening and back to the row on B or a pick", () => {
    const onChange = vi.fn();
    const { container, rerender } = render(withProvider(<Row onChange={onChange} />, {}));
    const row = container.querySelector(".sh-row");
    const options = () => Array.from(container.querySelectorAll<HTMLElement>("[role='option']"));
    click(row);
    expect(document.activeElement).toBe(options()[0]);
    options()[2].focus();
    rerender(withProvider(<Row onChange={onChange} />, {}));
    expect(document.activeElement).toBe(options()[2]);
    key(options()[2], "Escape");
    expect(container.querySelector("[role='listbox']")).toBeNull();
    expect(document.activeElement).toBe(row);
    click(row);
    click(options()[2]);
    expect(onChange).toHaveBeenCalledWith("5");
    expect(document.activeElement).toBe(row);
  });

  it.each([
    ["the current option", "5", 2],
    ["the first enabled one when none is current", "gone", 0],
    ["the first enabled one when the current one is disabled", OPTIONS[3].value, 0],
  ])("opens its own list with the focus on %s", (_what, value, at) => {
    const { container } = render(
      withProvider(
        <ShDropdownRow
          label="Notes per game"
          options={OPTIONS}
          value={value}
          menuTitle="Notes per game"
          onChange={() => undefined}
        />,
      ),
    );
    click(container.querySelector(".sh-row"));
    expect(document.activeElement).toBe(container.querySelectorAll("[role='option']")[at]);
  });

  it("gives focus back to a row's own target when buttons follow it", () => {
    const { container } = render(
      withProvider(
        <ShDropdownRow
          label="Notes per game"
          options={OPTIONS}
          value="auto"
          menuTitle="Notes per game"
          onChange={() => undefined}
          after={<ShButton onActivate={() => undefined}>Reset</ShButton>}
        />,
      ),
    );
    const target = container.querySelector(".sh-row__main");
    click(target);
    expect(document.activeElement?.getAttribute("role")).toBe("option");
    key(document.activeElement, "Escape");
    expect(document.activeElement).toBe(target);
  });

  it("takes B on the press under a host that lends no menu, focus going back to the row", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const moveTo = vi.fn(() => true);
    const ui: HostUiPort = {
      focus: { FocusTarget: MockFocusable, moveTo, buttonCodes: BUTTON_CODES },
    };
    const onChange = vi.fn();
    const { container } = render(withProvider(<Row onChange={onChange} />, ui));
    const row = container.querySelector(".sh-row");
    const first = () => calls.filter((c) => c.role === "option").slice(-4)[0];
    type PressHandler = (e: ReturnType<typeof press>["event"]) => boolean;
    click(row);
    expect(moveTo).toHaveBeenLastCalledWith(container.querySelector("[role='option']"));
    const down = press(BUTTON_CODES.DIR_DOWN);
    expect((first().onButtonDown as PressHandler)(down.event)).toBe(false);
    expect(down.stop).not.toHaveBeenCalled();
    const back = press(BUTTON_CODES.CANCEL);
    let taken = false;
    act(() => {
      taken = (first().onButtonDown as PressHandler)(back.event);
    });
    expect(taken).toBe(true);
    expect(back.stop).toHaveBeenCalled();
    expect(container.querySelector("[role='listbox']")).toBeNull();
    expect(moveTo).toHaveBeenLastCalledWith(row);
    click(row);
    click(container.querySelectorAll("[role='option']")[1]);
    expect(onChange).toHaveBeenCalledWith("3");
    expect(moveTo).toHaveBeenLastCalledWith(row);
    expect(container.querySelector("[role='listbox']")).toBeNull();
  });

  it("closes its open list or menu by B on the trigger, focus staying on the trigger", () => {
    const pick = { options: OPTIONS, value: "auto", menuTitle: "Notes", onChange: () => undefined };
    const { container } = render(
      withProvider(
        <>
          <Row />
          <ShDropdownChip {...pick} />
          <ShDropdownBox {...pick} />
          <ShActionMenu label="More" menuTitle="Note" actions={[{ id: "edit", label: "Edit" }]} />
        </>,
      ),
    );
    const triggers = Array.from(container.querySelectorAll<HTMLElement>("[aria-haspopup]"));
    expect(triggers).toHaveLength(4);
    for (const trigger of triggers) {
      key(trigger, "Escape");
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      click(trigger);
      trigger.focus();
      key(trigger, "Escape");
      expect(trigger.getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(trigger);
    }
  });

  it("takes B on the trigger's press under a host only while its list or menu is open", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const moveTo = vi.fn(() => true);
    const ui: HostUiPort = {
      focus: { FocusTarget: MockFocusable, moveTo, buttonCodes: BUTTON_CODES },
    };
    const { container } = render(
      withProvider(
        <>
          <Row />
          <ShActionMenu label="More" menuTitle="Note" actions={[{ id: "edit", label: "Edit" }]} />
        </>,
        ui,
      ),
    );
    type PressHandler = (e: ReturnType<typeof press>["event"]) => boolean;
    for (const popup of ["listbox", "menu"]) {
      const element = container.querySelector(`[aria-haspopup='${popup}']`);
      const props = () => calls.filter((c: Recorded) => c["aria-haspopup"] === popup).slice(-1)[0];
      expect(props()?.onButtonDown).toBeUndefined();
      click(element);
      expect(props()?.["aria-expanded"]).toBe(true);
      const back = press(BUTTON_CODES.CANCEL);
      let taken = false;
      act(() => {
        taken = (props()?.onButtonDown as PressHandler)(back.event);
      });
      expect(taken).toBe(true);
      expect(back.stop).toHaveBeenCalled();
      expect(props()?.["aria-expanded"]).toBe(false);
      expect(props()?.onButtonDown).toBeUndefined();
      expect(moveTo).toHaveBeenLastCalledWith(element);
    }
  });

  it("uses the host context menu when the host has one", () => {
    let shown: unknown = null;
    const ActionMenu = (p: { label?: string; children?: React.ReactNode }) => (
      <div data-title={p.label}>{p.children}</div>
    );
    const ActionMenuItem = (p: {
      onSelected: () => void;
      disabled?: boolean;
      children?: React.ReactNode;
    }) => (
      <button onClick={p.onSelected} disabled={p.disabled}>
        {p.children}
      </button>
    );
    const ui: HostUiPort = {
      choice: {
        ActionMenu,
        ActionMenuItem,
        openMenu: (menu: unknown) => {
          shown = menu;
        },
      },
    };
    const onChange = vi.fn();
    const { container } = render(withProvider(<Row onChange={onChange} />, ui));
    click(container.querySelector(".sh-row"));
    expect(container.querySelector("[role='listbox']")).toBeNull();
    const menu = render(shown as React.ReactElement);
    expect(menu.container.querySelector("[data-title]")?.getAttribute("data-title")).toBe(
      "Notes per game",
    );
    const items = Array.from(menu.container.querySelectorAll("button"));
    expect(items.map((b) => b.textContent)).toEqual(["✓\u00a0Auto · 1–5", "3", "5", "8"]);
    expect(items[3].disabled).toBe(true);
    click(items[1]);
    expect(onChange).toHaveBeenCalledWith("3");
  });

  it("opens the client's menu from every picker under a map that lends only the menu", () => {
    const openMenu = vi.fn();
    const ui: HostUiPort = { choice: { openMenu, ActionMenu: "div", ActionMenuItem: "button" } };
    const port: ShSettingsPort = {
      get: () => ({}),
      set: () => ({ status: "ok" }),
      subscribe: () => () => {},
    };
    const declaration = {
      sections: [
        {
          id: "look",
          label: "Look",
          fields: [
            {
              id: "mode",
              type: "select" as const,
              label: "Mode",
              default: "a",
              options: [
                { value: "a", label: "A" },
                { value: "b", label: "B" },
              ],
            },
          ],
        },
      ],
    };
    const { container } = render(
      withProvider(
        <>
          <Row />
          <ShDropdownChip options={OPTIONS} value="3" onChange={() => {}} menuTitle="Notes" />
          <ShDropdownBox options={OPTIONS} value="3" onChange={() => {}} menuTitle="Notes" />
          <ShDeclaredSettings declaration={declaration} port={port} />
        </>,
        ui,
      ),
    );
    for (const trigger of container.querySelectorAll("[aria-haspopup]")) click(trigger);
    expect(openMenu).toHaveBeenCalledTimes(4);
    expect(container.querySelector("[role='listbox']")).toBeNull();
  });

  it("gives a caller's own trigger the same behavior through the hook", () => {
    const onChange = vi.fn();
    const { container } = render(withProvider(<Trigger onChange={onChange} />));
    const trigger = container.querySelector("button") as HTMLElement;
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    click(container.querySelectorAll("[role='option']")[1]);
    expect(onChange).toHaveBeenCalledWith("3");
    expect(container.querySelector("[role='listbox']")).toBeNull();
  });

  it("shows a chip's label, or the raw value, and closes its popover without reporting", () => {
    const onChange = vi.fn();
    const listeners = recordListeners();
    const { container } = render(
      withProvider(
        <>
          <ShDropdownChip options={OPTIONS} value="3" onChange={onChange} menuTitle="Notes" />
          <ShDropdownChip options={OPTIONS} value="99" onChange={onChange} menuTitle="Notes" />
        </>,
      ),
    );
    const [known, raw] = Array.from(container.querySelectorAll<HTMLElement>(".sh-chip"));
    expect(known.textContent).toBe("3▾");
    expect(raw.textContent).toBe("99▾");
    expect(known.getAttribute("aria-haspopup")).toBe("listbox");
    click(known);
    expect(known.getAttribute("aria-expanded")).toBe("true");
    expect(container.querySelector(".sh-choice-list--popover")).not.toBeNull();
    click(known);
    expect(container.querySelector("[role='listbox']")).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
    expect(listeners.added).toEqual([]);
    listeners.restore();
  });

  it("falls back to the inline list when the host's choice family is incomplete", () => {
    const ui: HostUiPort = { choice: { openMenu: vi.fn() } };
    const { container } = render(withProvider(<Row />, ui));
    click(container.querySelector(".sh-row"));
    expect(container.querySelector("[role='listbox']")).not.toBeNull();
    expect(ui.choice?.openMenu).not.toHaveBeenCalled();
  });

  describe("Action menu", () => {
    const actions = (run = vi.fn()): ShMenuAction[] => [
      { id: "edit", label: "Edit note", onSelect: () => run("edit") },
      { id: "pin", label: "Pin", onSelect: () => run("pin"), disabled: true },
      { id: "delete", label: "Delete note", onSelect: () => run("delete"), tone: "danger" },
    ];
    const menu = (list: ShMenuAction[], ui?: HostUiPort) =>
      withProvider(<ShActionMenu actions={list} menuTitle="Note" label="More actions" />, ui);
    const trigger = (el: HTMLElement) => el.querySelector(".sh-circle-btn") as HTMLElement;
    const items = (el: HTMLElement) =>
      Array.from(el.querySelectorAll<HTMLElement>("[role='menuitem']"));

    it("opens a named menu from a labeled trigger, marking the danger action", () => {
      const { container } = render(menu(actions()));
      const button = trigger(container);
      expect(button.getAttribute("aria-label")).toBe("More actions");
      expect(button.querySelector("svg.sh-icon")).not.toBeNull();
      expect(button.getAttribute("aria-haspopup")).toBe("menu");
      expect(button.getAttribute("aria-expanded")).toBe("false");
      click(button);
      expect(button.getAttribute("aria-expanded")).toBe("true");
      expect(container.querySelector("[role='menu']")?.getAttribute("aria-label")).toBe("Note");
      const [edit, pin, del] = items(container);
      expect(edit.textContent).toBe("Edit note");
      expect(pin.getAttribute("aria-disabled")).toBe("true");
      expect(del.getAttribute("data-sh-tone")).toBe("danger");
      expect(edit.hasAttribute("data-sh-tone")).toBe(false);
    });

    it("runs an enabled action once and closes; a disabled one does nothing", () => {
      const run = vi.fn();
      const { container } = render(menu(actions(run)));
      click(trigger(container));
      click(items(container)[1]);
      expect(run).not.toHaveBeenCalled();
      expect(container.querySelector("[role='menu']")).not.toBeNull();
      click(items(container)[0]);
      expect(run).toHaveBeenCalledTimes(1);
      expect(run).toHaveBeenCalledWith("edit");
      expect(container.querySelector("[role='menu']")).toBeNull();
    });

    it("keeps the item in focus when a new port arrives with its own menu open", () => {
      const { container, rerender } = render(menu(actions(), {}));
      click(trigger(container));
      const [edit, , del] = items(container);
      expect(document.activeElement).toBe(edit);
      key(edit, "ArrowDown");
      expect(document.activeElement).toBe(del);
      rerender(menu(actions(), {}));
      expect(document.activeElement).toBe(items(container)[2]);
    });

    it("moves between enabled items with the arrows, without wrapping", () => {
      const run = vi.fn();
      const four: ShMenuAction[] = [
        { id: "a", label: "A", onSelect: run },
        { id: "b", label: "B", onSelect: run },
        { id: "c", label: "C", onSelect: run, disabled: true },
        { id: "d", label: "D", onSelect: run },
      ];
      const { container } = render(menu(four));
      click(trigger(container));
      const [a, b, , d] = items(container);
      expect(document.activeElement).toBe(a);
      expect(key(a, "ArrowDown").defaultPrevented).toBe(true);
      expect(document.activeElement).toBe(b);
      key(b, "ArrowDown");
      expect(document.activeElement).toBe(d);
      key(d, "ArrowUp");
      expect(document.activeElement).toBe(b);
      key(b, "ArrowUp");
      expect(document.activeElement).toBe(a);
      expect(key(a, "ArrowUp").defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(a);
    });

    it("gives a caller's own trigger the behavior and the focus return", () => {
      const run = vi.fn();
      function Own() {
        const m = useShActionMenu({ actions: actions(run), menuTitle: "Note" });
        return (
          <>
            <button
              ref={m.triggerRef as React.Ref<HTMLButtonElement>}
              aria-expanded={m.expanded}
              onClick={m.open}
            >
              open
            </button>
            {m.list}
          </>
        );
      }
      const listeners = recordListeners();
      try {
        const { container, unmount } = render(withProvider(<Own />));
        const button = container.querySelector("button") as HTMLElement;
        expect(button.getAttribute("aria-expanded")).toBe("false");
        click(button);
        expect(button.getAttribute("aria-expanded")).toBe("true");
        click(items(container)[2]);
        expect(run).toHaveBeenCalledWith("delete");
        expect(document.activeElement).toBe(button);
        unmount();
        expect(listeners.added).toEqual([]);
      } finally {
        listeners.restore();
      }
    });

    it("opens the client's menu with each action's text and no tone, running a pick once", () => {
      let shown: unknown = null;
      const props: Record<string, unknown>[] = [];
      const ActionMenu = (p: { label?: string; children?: React.ReactNode }) => (
        <div data-title={p.label}>{p.children}</div>
      );
      const ActionMenuItem = (p: {
        onSelected: () => void;
        disabled?: boolean;
        children?: React.ReactNode;
      }) => {
        props.push(p);
        return (
          <button onClick={p.onSelected} disabled={p.disabled}>
            {p.children}
          </button>
        );
      };
      const ui: HostUiPort = {
        choice: { ActionMenu, ActionMenuItem, openMenu: (menu: unknown) => void (shown = menu) },
      };
      const run = vi.fn();
      const { container } = render(menu(actions(run), ui));
      click(trigger(container));
      expect(container.querySelector("[role='menu']")).toBeNull();
      const host = render(shown as React.ReactElement);
      expect(host.container.querySelector("[data-title]")?.getAttribute("data-title")).toBe("Note");
      const buttons = Array.from(host.container.querySelectorAll("button"));
      expect(buttons.map((b) => [b.textContent, b.disabled])).toEqual([
        ["Edit note", false],
        ["Pin", true],
        ["Delete note", false],
      ]);
      for (const p of props) {
        expect(Object.keys(p).sort()).toEqual(["children", "disabled", "onSelected"]);
        expect((p.onSelected as () => void).length).toBe(0);
      }
      click(buttons[2]);
      expect(run.mock.calls).toEqual([["delete"]]);
    });

    it("closes its own menu with Escape or the trigger and gives focus back", () => {
      const run = vi.fn();
      const { container } = render(menu(actions(run)));
      const button = trigger(container);
      click(button);
      expect(document.activeElement).toBe(items(container)[0]);
      key(items(container)[0], "Escape");
      expect(container.querySelector("[role='menu']")).toBeNull();
      expect(document.activeElement).toBe(button);
      click(button);
      click(button);
      expect(container.querySelector("[role='menu']")).toBeNull();
      expect(run).not.toHaveBeenCalled();
    });
  });
});
