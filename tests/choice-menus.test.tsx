import { act, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ShActionMenu, ShChoiceCards, ShDropdownChip, ShDropdownRow } from "../src";
import type { HostUiPort, ShMenuAction } from "../src";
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

const noop = () => undefined;
const items = (el: ParentNode) => Array.from(el.querySelectorAll<HTMLElement>("[role='menuitem']"));
const menu = (list: ShMenuAction[], extra: Partial<Parameters<typeof ShActionMenu>[0]> = {}) => (
  <ShActionMenu actions={list} menuTitle="Shelf" label="More actions" {...extra} />
);
const trigger = (el: HTMLElement) => el.querySelector(".sh-circle-btn") as HTMLElement;

// The client's branch and line, drawn as a labelled group and a separator.
const lent = {
  ActionMenuBranch: (p: { label?: string; children?: ReactNode }) => (
    <div role="group" aria-label={p.label}>
      {p.children}
    </div>
  ),
  ActionMenuLine: () => <div role="separator" />,
};

// The client's three menu members, recording the menu it is asked to open.
function hostMenu() {
  const opened: ReactElement[] = [];
  const targets: unknown[] = [];
  const ActionMenu = (p: { label?: string; children?: ReactNode }) => (
    <div data-title={p.label}>{p.children}</div>
  );
  const ActionMenuItem = (p: {
    onSelected: () => void;
    disabled?: boolean;
    children?: ReactNode;
  }) => (
    <button disabled={p.disabled} onClick={p.onSelected}>
      {p.children}
    </button>
  );
  const ui: HostUiPort = {
    choice: {
      ActionMenu,
      ActionMenuItem,
      openMenu: (m: unknown, target?: unknown) => {
        opened.push(m as ReactElement);
        targets.push(target);
      },
    },
  };
  return { ui, opened, targets };
}

describe("Pickers", () => {
  it("shows an option's description and the title in the library's own list", () => {
    function Row() {
      const [value, setValue] = useState("fast");
      return (
        <ShDropdownRow
          label="Mode"
          menuTitle="Mode"
          showTitle
          value={value}
          onChange={setValue}
          options={[
            { value: "fast", label: "Fast", description: "Less detail, smoother" },
            { value: "fine", label: "Fine" },
          ]}
        />
      );
    }
    const { container } = render(withProvider(<Row />));
    click(container.querySelector(".sh-row"));
    const list = container.querySelector("[role='listbox']") as HTMLElement;
    const title = list.querySelector(".sh-choice-list__title") as HTMLElement;
    expect(title.textContent).toBe("Mode");
    expect(title.getAttribute("aria-hidden")).toBe("true");
    const [fast, fine] = Array.from(list.querySelectorAll("[role='option']"));
    expect(fast.querySelector(".sh-choice__label")?.textContent).toBe("Fast");
    expect(fast.querySelector(".sh-choice__desc")?.textContent).toBe("Less detail, smoother");
    expect(fine.querySelector(".sh-choice__desc")).toBeNull();
  });

  it("gives the client's menu each option's label alone, the current one marked", () => {
    const { ui, opened } = hostMenu();
    const { container } = render(
      withProvider(
        <ShDropdownRow
          label="Mode"
          menuTitle="Mode"
          value="fast"
          onChange={noop}
          options={[{ value: "fast", label: "Fast", description: "Less detail" }]}
        />,
        ui,
      ),
    );
    click(container.querySelector(".sh-row"));
    const shown = render(opened[0]).container;
    expect(shown.querySelector("button")?.textContent).toBe("✓\u00a0Fast");
  });

  it("puts a small label before a dropdown chip's value", () => {
    const { container } = render(
      withProvider(
        <ShDropdownChip
          label="Order by"
          options={[{ value: "name", label: "Name" }]}
          value="name"
          menuTitle="Order"
          onChange={noop}
        />,
      ),
    );
    const chip = container.querySelector(".sh-chip") as HTMLElement;
    expect(chip.querySelector(".sh-chip__label")?.textContent).toBe("Order by");
    expect(chip.textContent).toBe("Order byName▾");
  });
});

describe("The host's answer to a menu", () => {
  const options = [
    { value: "fast", label: "Fast" },
    { value: "fine", label: "Fine" },
  ];
  const pick = (onChange = noop as (value: string) => void) => (
    <ShDropdownRow
      label="Mode"
      menuTitle="Mode"
      value="fast"
      onChange={onChange}
      options={options}
    />
  );
  const answering = (answer: () => unknown) => {
    const host = hostMenu();
    const openMenu = vi.fn((m: unknown, target?: unknown) => {
      host.ui.choice?.openMenu?.(m, target);
      return answer();
    });
    return { ...host, openMenu, ui: { choice: { ...host.ui.choice, openMenu } } as HostUiPort };
  };
  const refusals: Array<[string, () => unknown]> = [
    ["refuses", () => ({ ok: false, code: "not-confirmed" })],
    [
      "throws",
      () => {
        throw new Error("no menu");
      },
    ],
  ];

  it.each(refusals)("opens the library's own list and menu when it %s", (_name, answer) => {
    const onChange = vi.fn();
    const { ui, openMenu } = answering(answer);
    const { container } = render(withProvider(pick(onChange), ui));
    const row = container.querySelector(".sh-row") as HTMLElement;
    click(row);
    const list = container.querySelectorAll<HTMLElement>("[role='option']");
    expect(document.activeElement).toBe(list[0]);
    click(list[1]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("fine");
    expect(document.activeElement).toBe(row);
    click(row);
    expect(openMenu).toHaveBeenCalledTimes(2);

    const more = render(withProvider(menu([{ id: "edit", label: "Edit" }]), ui)).container;
    click(trigger(more));
    expect(document.activeElement).toBe(items(more)[0]);
  });

  it.each([undefined, null, false, true, { ok: true }])("takes %o as opened", (answer) => {
    const { ui, opened } = answering(() => answer);
    const { container } = render(withProvider(pick(), ui));
    click(container.querySelector(".sh-row"));
    expect(opened).toHaveLength(1);
    expect(container.querySelector("[role='listbox']")).toBeNull();
  });

  it("anchors the menu to the focused stop when the activation names no element", () => {
    const { ui, targets } = hostMenu();
    const { container } = render(withProvider(pick(), ui));
    const row = container.querySelector(".sh-row") as HTMLElement;
    row.focus();
    key(row, "Enter");
    expect(targets).toEqual([row]);
    act(() => row.blur());
    click(row);
    expect(targets).toEqual([row, undefined]);
    const outside = document.createElement("button");
    document.body.appendChild(outside);
    outside.focus();
    click(row);
    expect(targets).toEqual([row, undefined, undefined]);
    outside.remove();
  });
});

describe("Action menus", () => {
  const grouped = (run = vi.fn()): ShMenuAction[] => [
    { id: "edit", label: "Edit", onSelect: () => run("edit") },
    { id: "copy", label: "Copy", onSelect: () => run("copy") },
    { id: "share", label: "Share", group: "out", tone: "accent", onSelect: () => run("share") },
    { id: "keep", label: "Keep", group: "out", tone: "ok", onSelect: () => run("keep") },
    { id: "delete", label: "Delete", group: "end", tone: "danger", onSelect: () => run("delete") },
  ];

  it("draws its own menu with the title, a line between groups and a closing item", () => {
    const run = vi.fn();
    const { container } = render(
      withProvider(menu(grouped(run), { showTitle: true, closeLabel: "Close" })),
    );
    click(trigger(container));
    const list = container.querySelector("[role='menu']") as HTMLElement;
    expect(list.querySelector(".sh-choice-list__title")?.textContent).toBe("Shelf");
    const children = Array.from(list.children, (c) =>
      c.getAttribute("role") === "separator" ? "|" : c.textContent,
    );
    expect(children).toEqual([
      "Shelf",
      "Edit",
      "Copy",
      "|",
      "Share",
      "Keep",
      "|",
      "Delete",
      "|",
      "Close",
    ]);
    expect(items(list).map((i) => i.getAttribute("data-sh-tone"))).toEqual([
      null,
      null,
      "accent",
      "ok",
      "danger",
      null,
    ]);
    click(items(list)[5]);
    expect(run).not.toHaveBeenCalled();
    expect(container.querySelector("[role='menu']")).toBeNull();
  });

  it("lets groups follow each other in the client's menu, closing item last", () => {
    const { ui, opened } = hostMenu();
    const run = vi.fn();
    const { container } = render(withProvider(menu(grouped(run), { closeLabel: "Close" }), ui));
    click(trigger(container));
    expect(container.querySelector("[role='menu']")).toBeNull();
    const shown = render(opened[0]).container;
    expect(Array.from(shown.querySelectorAll("button"), (b) => b.textContent)).toEqual([
      "Edit",
      "Copy",
      "Share",
      "Keep",
      "Delete",
      "Close",
    ]);
    expect(shown.querySelector("[role='separator']")).toBeNull();
    click(shown.querySelectorAll("button")[5]);
    expect(run).not.toHaveBeenCalled();
  });

  const withSubmenu = (run = vi.fn()): ShMenuAction[] => [
    { id: "play", label: "Play", onSelect: () => run("play") },
    {
      id: "move",
      label: "Move to",
      actions: [
        { id: "top", label: "Top", onSelect: () => run("top") },
        { id: "off", label: "Bottom", disabled: true, onSelect: () => run("bottom") },
        { id: "shelf", label: "Another shelf", group: "x", onSelect: () => run("shelf") },
      ],
    },
  ];

  it("opens a submenu beside its item, closed by left with focus back on the item", () => {
    const run = vi.fn();
    const listeners = recordListeners();
    const { container } = render(withProvider(menu(withSubmenu(run))));
    click(trigger(container));
    const branch = items(container)[1];
    expect(branch.getAttribute("aria-haspopup")).toBe("menu");
    key(branch, "ArrowRight");
    const sub = container.querySelectorAll("[role='menu']")[1] as HTMLElement;
    expect(sub.getAttribute("aria-label")).toBe("Move to");
    expect(sub.classList.contains("sh-choice-list--sub")).toBe(true);
    expect(items(sub).map((i) => i.textContent)).toEqual(["Top", "Bottom", "Another shelf"]);
    expect(sub.querySelectorAll("[role='separator']")).toHaveLength(1);
    expect(document.activeElement).toBe(items(sub)[0]);
    key(items(sub)[0], "ArrowDown");
    expect(document.activeElement).toBe(items(sub)[2]);
    key(items(sub)[2], "ArrowLeft");
    expect(container.querySelectorAll("[role='menu']")).toHaveLength(1);
    expect(document.activeElement).toBe(branch);
    expect(listeners.added).toEqual([]);
    listeners.restore();
  });

  it("gives focus to the trigger or the branch item before its menu or submenu goes", () => {
    const { container } = render(withProvider(menu(withSubmenu())));
    const leftFor: (Element | null)[] = [];
    container.addEventListener("focusout", (e) => {
      if ((e.target as Element).matches("[role='menuitem']"))
        leftFor.push(e.relatedTarget as Element);
    });
    const button = trigger(container);
    click(button);
    key(document.activeElement, "Escape");
    click(button);
    key(document.activeElement, "Enter");
    click(button);
    const branch = items(container)[1];
    key(document.activeElement, "ArrowDown");
    key(branch, "ArrowRight");
    key(document.activeElement, "ArrowLeft");
    key(branch, "ArrowRight");
    key(document.activeElement, "Escape");
    const named = new Map<Element | null, string>([
      [button, "trigger"],
      [branch, "branch item"],
    ]);
    const names = leftFor.map((to) => named.get(to) ?? to?.textContent);
    expect(names).toEqual([
      "trigger",
      "trigger",
      "branch item",
      "Top",
      "branch item",
      "Top",
      "branch item",
    ]);
  });

  it("closes a submenu with B; a submenu action runs once and closes the menu", () => {
    const run = vi.fn();
    const { container } = render(withProvider(menu(withSubmenu(run))));
    click(trigger(container));
    click(items(container)[1]);
    const sub = () => container.querySelectorAll("[role='menu']")[1] as HTMLElement;
    key(items(sub())[0], "Escape");
    expect(container.querySelectorAll("[role='menu']")).toHaveLength(1);
    click(items(container)[1]);
    click(items(sub())[1]);
    expect(run).not.toHaveBeenCalled();
    click(items(sub())[0]);
    expect(run.mock.calls).toEqual([["top"]]);
    expect(container.querySelector("[role='menu']")).toBeNull();
    expect(document.activeElement).toBe(trigger(container));
  });

  it("opens the client's menu at the element the activation came from", () => {
    const { ui, opened, targets } = hostMenu();
    const { calls, MockFocusable } = createMockFocusable();
    const focus = { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES };
    const { container } = render(
      withProvider(
        <>
          <ShDropdownRow label="Mode" menuTitle="Mode" value="a" onChange={noop} options={[]} />
          {menu([{ id: "edit", label: "Edit" }])}
        </>,
        { ...ui, focus },
      ),
    );
    const row = container.querySelector(".sh-row") as HTMLElement;
    const openRow = calls.find((c) => c["aria-haspopup"] === "listbox")?.onActivate;
    act(() => (openRow as (e: unknown) => void)({ currentTarget: row }));
    act(() => (calls.find((c) => c["aria-haspopup"] === "menu")?.onActivate as () => void)());
    expect(opened).toHaveLength(2);
    expect(targets).toEqual([row, trigger(container)]);
  });

  it("draws the client's line between groups and before the closing item", () => {
    const { ui, opened } = hostMenu();
    const lined = {
      ...ui,
      choice: { ...ui.choice, ActionMenuLine: lent.ActionMenuLine },
    };
    const { container } = render(withProvider(menu(grouped(), { closeLabel: "Close" }), lined));
    click(trigger(container));
    const shown = render(opened[0]).container.firstElementChild as HTMLElement;
    expect(Array.from(shown.children, (c) => c.textContent || "|")).toEqual([
      "Edit",
      "Copy",
      "|",
      "Share",
      "Keep",
      "|",
      "Delete",
      "|",
      "Close",
    ]);
  });

  it("opens a submenu in the client's menu through its branch member", () => {
    const { ui, opened } = hostMenu();
    const picked = vi.fn();
    const { container } = render(
      withProvider(menu(withSubmenu(picked)), { ...ui, choice: { ...ui.choice, ...lent } }),
    );
    click(trigger(container));
    expect(container.querySelector("[role='menu']")).toBeNull();
    const shown = render(opened[0]).container;
    const group = shown.querySelector("[role='group']") as HTMLElement;
    expect(group.getAttribute("aria-label")).toBe("Move to");
    expect(Array.from(group.children, (c) => c.textContent || "|")).toEqual([
      "Top",
      "Bottom",
      "|",
      "Another shelf",
    ]);
    expect(group.querySelector("button[disabled]")?.textContent).toBe("Bottom");
    click(group.querySelector("button"));
    expect(picked).toHaveBeenCalledExactlyOnceWith("top");
  });

  const nested = (chosen = vi.fn()): ShMenuAction[] => [
    {
      id: "shelf",
      label: "Shelf",
      actions: [
        { id: "rename", label: "Rename", onSelect: () => chosen("rename") },
        {
          id: "display",
          label: "Display",
          actions: [
            { id: "wide", label: "Wide", onSelect: () => chosen("wide") },
            { id: "tall", label: "Tall", onSelect: () => chosen("tall") },
          ],
        },
      ],
    },
  ];

  it("opens a submenu inside a submenu, each closed on its own back to its item", () => {
    const chosen = vi.fn();
    const { container } = render(withProvider(menu(nested(chosen))));
    click(trigger(container));
    const lists = () => Array.from(container.querySelectorAll<HTMLElement>("[role='menu']"));
    key(items(lists()[0])[0], "ArrowRight");
    const display = items(lists()[1])[1];
    key(display, "ArrowRight");
    expect(lists().map((l) => l.getAttribute("aria-label"))).toEqual(["Shelf", "Shelf", "Display"]);
    expect(lists()[2].style.getPropertyValue("--sh-menu-depth")).toBe("2");
    expect(document.activeElement).toBe(items(lists()[2])[0]);
    key(items(lists()[2])[0], "ArrowDown");
    expect(document.activeElement).toBe(items(lists()[2])[1]);
    key(document.activeElement, "ArrowLeft");
    expect(lists()).toHaveLength(2);
    expect(document.activeElement).toBe(display);
    key(display, "ArrowRight");
    key(document.activeElement, "Escape");
    expect(lists()).toHaveLength(2);
    expect(document.activeElement).toBe(display);
    click(display);
    click(items(lists()[2])[1]);
    expect(chosen.mock.calls).toEqual([["tall"]]);
    expect(lists()).toHaveLength(0);
    expect(document.activeElement).toBe(trigger(container));
  });

  it("closes the deeper submenus when another branch of the same list opens", () => {
    const list = nested();
    const shelf = list[0].actions ?? [];
    const twoBranches: ShMenuAction[] = [
      {
        ...list[0],
        actions: [...shelf, { id: "more", label: "More", actions: [{ id: "x", label: "X" }] }],
      },
    ];
    const { container } = render(withProvider(menu(twoBranches)));
    click(trigger(container));
    const lists = () => Array.from(container.querySelectorAll<HTMLElement>("[role='menu']"));
    key(items(lists()[0])[0], "ArrowRight");
    key(items(lists()[1])[1], "ArrowRight");
    click(items(lists()[1])[2]);
    expect(lists().map((l) => l.getAttribute("aria-label"))).toEqual(["Shelf", "Shelf", "More"]);
  });

  it("nests the client's branch inside its branch for a submenu inside a submenu", () => {
    const { ui, opened } = hostMenu();
    const picked = vi.fn();
    const { container } = render(
      withProvider(menu(nested(picked)), { ...ui, choice: { ...ui.choice, ...lent } }),
    );
    click(trigger(container));
    const shown = render(opened[0]).container;
    const inner = shown.querySelector("[role='group'] [role='group']") as HTMLElement;
    expect(inner.getAttribute("aria-label")).toBe("Display");
    expect(Array.from(inner.querySelectorAll("button"), (b) => b.textContent)).toEqual([
      "Wide",
      "Tall",
    ]);
    click(inner.querySelectorAll("button")[1]);
    expect(picked).toHaveBeenCalledExactlyOnceWith("tall");
  });

  it("opens its own menu for a submenu without the client's branch member", () => {
    const { ui, opened } = hostMenu();
    const { calls, MockFocusable } = createMockFocusable();
    const { container } = render(
      withProvider(menu(withSubmenu()), {
        ...ui,
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      }),
    );
    const open = calls.find((c) => c["aria-haspopup"] === "menu")?.onActivate as () => void;
    act(() => open());
    expect(opened).toHaveLength(0);
    expect(container.querySelector("[role='menu']")).not.toBeNull();
    const branch = [...calls].reverse().find((c) => c["data-sh-branch"] === "move");
    const right = branch?.onGamepadDirection as (e: unknown) => boolean;
    act(() => {
      expect(right(press(BUTTON_CODES.DIR_RIGHT).event)).toBe(true);
    });
    expect(container.querySelectorAll("[role='menu']")).toHaveLength(2);
  });
});

describe("The action the focus starts on", () => {
  const snooze = (initial?: string, off?: string): ShMenuAction[] =>
    ["day", "week", "month", "never"].map((id) => ({
      id,
      label: id,
      initial: id === initial || undefined,
      disabled: id === off || undefined,
    }));
  const later = (actions: ShMenuAction[]): ShMenuAction[] => [
    { id: "play", label: "Play" },
    { id: "later", label: "Not now", actions },
  ];

  it("starts on the initial action of the library's own menu, else on the first", () => {
    const marked = render(withProvider(menu(snooze("week")))).container;
    click(trigger(marked));
    expect(document.activeElement?.textContent).toBe("week");
    expect(items(marked)[1].getAttribute("data-sh-initial")).toBe("true");
    expect(items(marked)[0].hasAttribute("data-sh-initial")).toBe(false);

    const plain = render(withProvider(menu(snooze()))).container;
    click(trigger(plain));
    expect(document.activeElement?.textContent).toBe("day");
  });

  it("starts a submenu on its initial action, every time it opens", () => {
    const { container } = render(withProvider(menu(later(snooze("week")))));
    click(trigger(container));
    const branch = items(container)[1];
    key(branch, "ArrowRight");
    expect(document.activeElement?.textContent).toBe("week");
    key(document.activeElement, "ArrowLeft");
    expect(document.activeElement).toBe(branch);
    key(branch, "ArrowRight");
    expect(document.activeElement?.textContent).toBe("week");
  });

  it("starts on the first action when the initial one is disabled", () => {
    const { container } = render(withProvider(menu(later(snooze("week", "week")))));
    click(trigger(container));
    key(items(container)[1], "ArrowRight");
    expect(document.activeElement?.textContent).toBe("day");
  });

  it("hands the host's initial props to the initial item of the client's menu alone", () => {
    const { ui, opened } = hostMenu();
    const seen: Array<Record<string, unknown>> = [];
    const ActionMenuItem = (p: Record<string, unknown>) => {
      seen.push(p);
      return null;
    };
    const ActionMenuBranch = (p: Record<string, unknown> & { children?: ReactNode }) => {
      seen.push(p);
      return <>{p.children}</>;
    };
    const choice = { ...ui.choice, ActionMenuItem, ActionMenuBranch, initialItem: { start: 1 } };
    const nestedInitial = later(snooze("week"));
    nestedInitial[1] = { ...nestedInitial[1], initial: true };
    const { container } = render(withProvider(menu(nestedInitial), { choice }));
    click(trigger(container));
    render(opened[0]);
    const started = seen.filter((p) => p.start === 1).map((p) => p.label ?? p.children);
    expect(started).toEqual(["Not now", "week"]);
    expect(seen).toHaveLength(6);
  });

  it("keeps the item's own key and disabled over the host's initial props", () => {
    const { ui, opened } = hostMenu();
    const choice = { ...ui.choice, initialItem: { key: "lent", disabled: false, start: 1 } };
    const { container } = render(withProvider(menu(snooze("week", "week")), { choice }));
    click(trigger(container));
    const week = (opened[0].props as { children: ReactElement[] }).children[1];
    expect(week.key).toBe("week");
    expect((week.props as Record<string, unknown>).disabled).toBe(true);
    expect((week.props as Record<string, unknown>).start).toBe(1);
  });

  it("opens the client's menu as before when the host gives no initial props", () => {
    const { ui, opened } = hostMenu();
    const { container } = render(withProvider(menu(snooze("week")), ui));
    click(trigger(container));
    const shown = render(opened[0]).container;
    expect(Array.from(shown.querySelectorAll("button"), (b) => b.attributes.length)).toEqual([
      0, 0, 0, 0,
    ]);
  });
});

describe("Choice cards", () => {
  const cards = [
    { value: "off", title: "Off", body: "Nothing is recorded" },
    { value: "background", title: "Background", body: "The last minutes are kept" },
    { value: "manual", title: "Manual", disabled: true },
  ];

  it("chooses a card only by activation, reporting the new value once", () => {
    const changes: string[] = [];
    function Mode() {
      const [value, setValue] = useState("off");
      return (
        <ShChoiceCards
          ariaLabel="Recording"
          cards={cards}
          value={value}
          onChange={(next) => {
            changes.push(next);
            setValue(next);
          }}
        />
      );
    }
    const { container } = render(withProvider(<Mode />));
    const group = container.querySelector("[role='radiogroup']") as HTMLElement;
    expect(group.getAttribute("aria-label")).toBe("Recording");
    const [off, background, manual] = Array.from(
      group.querySelectorAll<HTMLElement>("[role='radio']"),
    );
    expect(off.getAttribute("aria-checked")).toBe("true");
    expect(off.querySelector(".sh-choice-card__marker")?.getAttribute("aria-hidden")).toBe("true");
    expect(background.querySelector(".sh-choice-card__body")?.textContent).toBe(
      "The last minutes are kept",
    );
    background.focus();
    expect(changes).toEqual([]);
    click(off);
    click(background);
    click(manual);
    expect(changes).toEqual(["background"]);
    expect(background.getAttribute("aria-checked")).toBe("true");
  });

  it("lays choice cards out as a column, each chosen by its activation", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onChange = vi.fn();
    render(
      withProvider(
        <ShChoiceCards ariaLabel="Recording" cards={cards} value="off" onChange={onChange} />,
        {
          focus: { FocusTarget: MockFocusable },
        },
      ),
    );
    expect(calls.find((c) => c.role === "radiogroup")?.["flow-children"]).toBe("column");
    const background = calls.find((c) => c.role === "radio" && c["aria-checked"] === false);
    (background?.onActivate as () => void)();
    expect(onChange).toHaveBeenCalledWith("background");
  });
});

describe("Dropdown row width", () => {
  const base = readCss("base.css");
  const basis = Number(
    /\.sh-row__text:has\(~ \.sh-row__control > \.sh-pill\) \{ flex: 1 1 (\d+)px; \}/.exec(
      base,
    )?.[1],
  );
  // The flex line breaks before the box when the label's basis, the gap and the box pass the row.
  const under = (inside: number, box: number, gap = 10) => basis + gap + box > inside;

  it("drops the box under the label on every surface where the label beside it would get less than its basis", () => {
    expect(base).toMatch(
      /:where\(\[data-sh-plugin\]\) :is\(\.sh-row, \.sh-row__main\):has\(> \.sh-row__control > \.sh-pill\) \{ flex-wrap: wrap; row-gap: 4px; \}/,
    );
    expect(base).toContain(
      ':where([data-sh-plugin][data-sh-surface="qam"]) :is(.sh-row, .sh-row__main):has(> .sh-row__control > .sh-pill) { row-gap: var(--sh-pick-row-gap, 0); }',
    );
    expect(base).toMatch(
      /:where\(\[data-sh-plugin\]\) \.sh-row__control:has\(> \.sh-pill\) \{ min-width: 0; max-width: 100%; \}/,
    );
    expect(base).toMatch(
      /:where\(\[data-sh-plugin\]\) \.sh-row__control > \.sh-pill \{ flex: 1 1 auto; min-width: 0; \}/,
    );
    expect(basis).toBe(120);
    // A 312 px side panel column (280 inside its padding): the long value's 264 px box left the
    // label 6 px beside it, so it goes under; the 80 px one leaves 190 and stays beside.
    expect(under(280, 264)).toBe(true);
    expect(under(280, 80)).toBe(false);
    // Beside on a page, 250 px wide, from a 380 px row up; 200 in a narrow page.
    expect(under(380, 250)).toBe(false);
    expect(under(379, 250)).toBe(true);
    expect(under(169, 200)).toBe(true);
  });

  it("keeps the box under the label in a Quick Access panel and at 250 px on a page", () => {
    expect(base).toMatch(
      /\[data-sh-surface="qam"\]\) \.sh-row__control:has\(> \.sh-pill\) \{ flex: 1 0 100%; \}/,
    );
    expect(base).toMatch(
      /\[data-sh-surface="page"\]\) \.sh-row__control:has\(> \.sh-pill\) \{ flex: 0 1 250px; \}/,
    );
    expect(base).toMatch(
      /max-width: 599px\)[\s\S]*\.sh-row__control:has\(> \.sh-pill\) \{ flex-basis: 200px; \}/,
    );
    const { container } = render(
      withProvider(
        <ShDropdownRow
          label="Mode"
          menuTitle="Mode"
          value="a"
          onChange={noop}
          options={[{ value: "a", label: "A" }]}
        />,
      ),
    );
    const row = container.querySelector(".sh-row") as HTMLElement;
    const text = row.querySelector(":scope > .sh-row__text");
    expect(text?.nextElementSibling?.matches(".sh-row__control")).toBe(true);
  });
});
