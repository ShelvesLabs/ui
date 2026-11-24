import { describe, expect, it, vi } from "vitest";
import { ShCapabilityList, ShPluginRow } from "../src";
import {
  ShCapsule,
  ShHeroHeader,
  ShHubRow,
  ShIdentity,
  ShPluginList,
  ShSidecarPanel,
} from "../src/hub";
import type { ShPluginListItem, ShPluginListProps } from "../src/hub";
import * as packageEntry from "../src";
import * as hubEntry from "../src/hub";
import { click, createMockFocusable, render, withProvider } from "./helpers";
import { A, B, DOWN, MENU, UP, X, absorbed, deliver, hostPort, press } from "./reorder-helpers";

const Icon = () => <svg data-icon="" />;

describe("Hub components", () => {
  it("renders a plugin row with tile, dot, eye and chevron, opening on A", () => {
    const onOpen = vi.fn();
    const onToggleTab = vi.fn();
    const { container } = render(
      withProvider(
        <ShPluginRow
          icon={<Icon />}
          iconBg="#2f6fd6"
          name="Game Notes"
          subtitle="update ready"
          state="warning"
          stateLabel="Update ready"
          tabShown
          onToggleTab={onToggleTab}
          tabLabel="Show tab in QAM"
          onOpen={onOpen}
          selected
        />,
      ),
    );
    const row = container.querySelector(".sh-row.sh-plugin-row") as HTMLElement;
    const tile = row.querySelector(".sh-row__icon .sh-plugin-icon") as HTMLElement;
    expect(tile.style.getPropertyValue("--sh-icon-bg")).toBe("#2f6fd6");
    expect(row.querySelector(".sh-row__label")?.textContent).toBe("Game Notes");
    expect(row.querySelector(".sh-row__desc")?.textContent).toBe("update ready");
    expect(row.querySelector(".sh-row__control .sh-dot")?.getAttribute("data-sh-state")).toBe(
      "warning",
    );
    expect(row.querySelector(".sh-row__control .sh-sr-only")?.textContent).toBe("Update ready");
    const eye = row.querySelector(".sh-row__after button") as HTMLElement;
    expect(eye.getAttribute("aria-label")).toBe("Show tab in QAM");
    expect(eye.getAttribute("aria-pressed")).toBe("true");
    expect(row.querySelector(".sh-row__after .sh-chevron")).not.toBeNull();
    expect(row.getAttribute("data-sh-selected")).toBe("true");
    expect(row.getAttribute("data-sh-state")).toBe("warning");
    click(row.querySelector(".sh-row__main"));
    expect(onOpen).toHaveBeenCalledTimes(1);
    click(eye);
    expect(onToggleTab).toHaveBeenCalledTimes(1);
  });

  it("makes a plugin row's two targets host focus targets, with no options action", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(
        <ShPluginRow
          icon={<Icon />}
          name="Game Notes"
          state="ok"
          stateLabel="Up to date"
          tabShown={false}
          onToggleTab={vi.fn()}
          tabLabel="Show tab"
          onOpen={vi.fn()}
        />,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const row = container.querySelector(".sh-row") as HTMLElement;
    expect(row.querySelectorAll("[data-focus-class]")).toHaveLength(2);
    expect(row.querySelector(".sh-row__main")?.hasAttribute("data-focus-class")).toBe(true);
    expect(
      row.querySelector(".sh-row__after .sh-circle-btn")?.hasAttribute("data-focus-class"),
    ).toBe(true);
    expect(calls.every((c) => c.onOptionsButton === undefined)).toBe(true);
  });

  it("draws the hub row, a catalog capsule, the hero band, an identity block and the sidecar frame", () => {
    const onHub = vi.fn();
    const onCapsule = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShHubRow
            icon={<Icon />}
            title="ShelvesHub"
            subtitle="Up to date"
            state="ok"
            stateLabel="Up to date"
            onActivate={onHub}
          />
          <ShCapsule
            title="Game Notes"
            description="Notes per game"
            icon={<Icon />}
            iconBg="#2f6fd6"
            art="linear-gradient(red, blue)"
            tags={<span>tag</span>}
            cornerTag="INSTALLED"
            onActivate={onCapsule}
          />
          <ShCapsule title="Bare" />
          <ShHeroHeader
            title="Game Notes"
            icon={<Icon />}
            meta="Example Author"
            tags={<span>tag</span>}
            aside={<button type="button">Install</button>}
          />
          <ShIdentity
            icon={<Icon />}
            iconBg="#123456"
            title="Game Notes"
            meta="1.2.0"
            tags="tags"
          />
          <ShSidecarPanel
            tabs={<nav>tabs</nav>}
            toolbar={<button type="button">Filter</button>}
            ariaLabel="Plugin"
          >
            body
          </ShSidecarPanel>
        </>,
      ),
    );
    const hub = container.querySelector(".sh-hub-row") as HTMLElement;
    expect(hub.querySelector(".sh-row__label")?.textContent).toBe("ShelvesHub");
    expect(hub.querySelector(".sh-row__meta .sh-dot")?.getAttribute("data-sh-state")).toBe("ok");
    expect(hub.querySelector(".sh-row__icon .sh-plugin-icon [data-icon]")).not.toBeNull();
    click(hub);
    expect(onHub).toHaveBeenCalledTimes(1);

    const [capsule, bare] = Array.from(container.querySelectorAll<HTMLElement>(".sh-capsule"));
    expect(capsule.style.getPropertyValue("--sh-art")).toBe("linear-gradient(red, blue)");
    expect(capsule.style.getPropertyValue("--sh-icon-bg")).toBe("#2f6fd6");
    expect(capsule.querySelector(".sh-capsule__corner")?.textContent).toBe("INSTALLED");
    expect(capsule.querySelector(".sh-capsule__desc")?.textContent).toBe("Notes per game");
    expect(capsule.querySelector(".sh-capsule__tags")?.textContent).toBe("tag");
    click(capsule);
    expect(onCapsule).toHaveBeenCalledTimes(1);
    expect(bare.getAttribute("style")).toBeNull();
    expect(bare.querySelector(".sh-capsule__desc, .sh-capsule__tags, .sh-plugin-icon")).toBeNull();

    const hero = container.querySelector(".sh-hero") as HTMLElement;
    expect(hero.querySelector("h2.sh-hero__title")?.textContent).toBe("Game Notes");
    expect(hero.querySelector(".sh-hero__meta")?.textContent).toBe("Example Author");
    expect(hero.querySelector(".sh-chips")?.textContent).toBe("tag");
    expect(hero.querySelector(".sh-hero__aside button")?.textContent).toBe("Install");

    const identity = container.querySelector(".sh-identity") as HTMLElement;
    expect(
      (identity.querySelector(".sh-identity__icon") as HTMLElement).style.getPropertyValue(
        "--sh-icon-bg",
      ),
    ).toBe("#123456");
    expect(identity.querySelector(".sh-identity__meta")?.textContent).toBe("1.2.0");
    expect(identity.querySelector(".sh-chips")?.textContent).toBe("tags");

    const panel = container.querySelector(".sh-sidecar") as HTMLElement;
    expect(panel.getAttribute("aria-label")).toBe("Plugin");
    expect(panel.getAttribute("role")).toBe("region");
    expect(Array.from(panel.children, (c) => c.className || c.tagName)).toEqual([
      "NAV",
      "sh-sidecar__toolbar",
      "sh-sidecar__body",
    ]);
  });

  it("lists capabilities as focusable rows with label, note and id", () => {
    const { container } = render(
      withProvider(
        <ShCapabilityList
          ariaLabel="Capabilities"
          items={[
            { id: "ui.overlay", label: "Overlay left of the QAM", note: "While a game runs" },
            { id: "game.session.read", label: "Read game sessions" },
            { id: "storage.local", label: "Local storage" },
          ]}
          footer="Declared by the author"
        />,
      ),
    );
    const list = container.querySelector("ul.sh-caps") as HTMLElement;
    expect(list.getAttribute("aria-label")).toBe("Capabilities");
    const rows = Array.from(list.querySelectorAll("li.sh-caps__row"));
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.getAttribute("tabindex") === "0")).toBe(true);
    expect(rows[0].textContent).toContain("Overlay left of the QAM");
    expect(rows[0].querySelector(".sh-caps__note")?.textContent).toBe("While a game runs");
    expect(rows[1].querySelector(".sh-caps__note")).toBeNull();
    expect(rows[0].querySelector(".sh-caps__id")?.textContent).toBe("ui.overlay");
    expect(container.querySelector(".sh-section__note")?.textContent).toBe(
      "Declared by the author",
    );
  });

  it("exports every composite from ./hub, the first seven from the root", () => {
    const seven = [
      "ShCapabilityList",
      "ShCapsule",
      "ShHeroHeader",
      "ShHubRow",
      "ShIdentity",
      "ShPluginRow",
      "ShSidecarPanel",
    ] as const;
    const added = [
      "ShNotificationEntry",
      "ShNotificationList",
      "ShPluginList",
      "ShToast",
      "ShToastStack",
      "filterNotifications",
    ] as const;
    expect(Object.keys(hubEntry).sort()).toEqual([...seven, ...added].sort());
    for (const name of seven) expect(packageEntry[name], name).toBe(hubEntry[name]);
    for (const name of added) expect(name in packageEntry, name).toBe(false);
  });
});

describe("Plugin list", () => {
  const PLUGINS: ShPluginListItem[] = [
    {
      id: "notes",
      icon: <Icon />,
      iconBg: "#2f6fd6",
      name: "Game Notes",
      subtitle: "1.2.0",
      state: "ok",
      stateLabel: "Running",
      tab: { shown: true, label: "Own tab" },
      selected: true,
    },
    {
      id: "clock",
      icon: <Icon />,
      name: "Clock",
      subtitle: "failed",
      state: "danger",
      stateLabel: "Failed",
      retry: "Retry",
    },
    {
      id: "radio",
      icon: <Icon />,
      name: "Radio",
      subtitle: "0.3.0",
      state: "ok",
      stateLabel: "Running",
      tab: { shown: false, label: "Own tab" },
    },
  ];
  const TEXTS = {
    grab: "Reorder",
    drop: "Put here",
    cancel: "Cancel",
    up: "Move",
    down: "Move",
    open: "Open",
    menu: "Options",
  };

  function drawn(props: Partial<ShPluginListProps> = {}, moveTo?: (el: Element) => boolean) {
    const host = hostPort(moveTo ? { focus: { moveTo } } : {});
    const all: ShPluginListProps = {
      plugins: PLUGINS,
      texts: TEXTS,
      onOpen: vi.fn(),
      onToggleTab: vi.fn(),
      onReorder: vi.fn(),
      ...props,
    };
    const view = render(withProvider(<ShPluginList {...all} />, host.ui));
    const row = (id: string) =>
      view.container.querySelector(`[data-sh-reorder-row="${id}"]`) as HTMLElement;
    const target = (id: string) => row(id).querySelector("[data-sh-reorder-target]") as HTMLElement;
    const send = (id: string, name: string, ...args: unknown[]) =>
      deliver(host.inputs(target(id)), name, ...args);
    return { ...view, props: all, ui: host.ui, row, target, send, inputs: host.inputs };
  }

  it("draws each plugin as a row with tile, name, state, dot, the eye when it declares a tab, and the chevron", () => {
    const list = drawn({ label: "Plugins" });
    expect(list.container.querySelector("ul")?.getAttribute("aria-label")).toBe("Plugins");
    const notes = list.row("notes");
    expect(notes.querySelector(".sh-plugin-icon")?.getAttribute("style")).toContain("#2f6fd6");
    expect(notes.querySelector(".sh-row__label")?.textContent).toBe("Game Notes");
    expect(notes.querySelector(".sh-row__desc")?.textContent).toBe("1.2.0");
    expect(notes.querySelector(".sh-row__control .sh-dot")?.getAttribute("data-sh-state")).toBe(
      "ok",
    );
    expect(notes.querySelector(".sh-row")?.getAttribute("data-sh-selected")).toBe("true");
    const eye = notes.querySelector(".sh-row__after .sh-circle-btn") as HTMLElement;
    expect(eye.getAttribute("aria-label")).toBe("Own tab");
    expect(eye.getAttribute("aria-pressed")).toBe("true");
    expect(notes.querySelector(".sh-row__after .sh-chevron")).not.toBeNull();
    const retry = list.row("clock").querySelectorAll(".sh-circle-btn");
    expect(Array.from(retry, (b) => b.getAttribute("aria-label"))).toEqual(["Retry"]);
    expect(list.row("clock").querySelector(".sh-chevron")).not.toBeNull();
    expect(list.row("radio").querySelector(".sh-circle-btn")?.getAttribute("aria-pressed")).toBe(
      "false",
    );
  });

  it("opens a plugin on A and on a click, and only the eye changes its tab", () => {
    const onRetry = vi.fn();
    const list = drawn({ onRetry });
    click(list.row("clock").querySelector(".sh-circle-btn"));
    expect(onRetry).toHaveBeenCalledWith("clock");
    list.send("clock", "onActivate", press(A));
    click(list.target("radio"));
    expect(list.props.onOpen).toHaveBeenNthCalledWith(1, "clock");
    expect(list.props.onOpen).toHaveBeenNthCalledWith(2, "radio");
    expect(list.props.onToggleTab).not.toHaveBeenCalled();
    click(list.row("radio").querySelector(".sh-circle-btn"));
    expect(list.props.onToggleTab).toHaveBeenCalledWith("radio");
    expect(list.props.onOpen).toHaveBeenCalledTimes(2);
  });

  it("moves a row with X, the D-pad and A, saving the new order once; B undoes", () => {
    const list = drawn();
    const t = list.inputs(list.target("notes"));
    expect(t.onOKActionDescription).toBe("Open");
    expect(t.onSecondaryActionDescription).toBe("Reorder");
    expect(
      list.inputs(list.row("notes").querySelector(".sh-circle-btn")).onSecondaryActionDescription,
    ).toBeUndefined();
    const x = press(X);
    expect(list.send("notes", "onButtonDown", x)).toBe(true);
    expect(absorbed(x)).toBe(true);
    list.send("notes", "onButtonDown", press(DOWN));
    list.send("notes", "onButtonDown", press(B));
    expect(list.props.onReorder).not.toHaveBeenCalled();
    list.send("notes", "onButtonDown", press(X));
    list.send("notes", "onButtonDown", press(DOWN));
    list.send("notes", "onOKButton", press(A));
    expect(list.props.onReorder).toHaveBeenCalledTimes(1);
    expect(list.props.onReorder).toHaveBeenCalledWith(["clock", "notes", "radio"]);
    expect(list.props.onOpen).not.toHaveBeenCalled();
  });

  it("opens the caller's menu on ≡ under the row, runs an entry once and gives focus back", () => {
    const hide = vi.fn();
    const moveTo = vi.fn(() => true);
    const list = drawn(
      {
        menu: (id) => [
          { id: "hide", label: `Hide ${id}`, onSelect: () => hide(id) },
          { id: "logs", label: "Logs", onSelect: vi.fn() },
        ],
      },
      moveTo,
    );
    expect(list.inputs(list.target("clock")).onMenuActionDescription).toBe("Options");
    const menu = press(MENU);
    expect(list.send("clock", "onButtonDown", menu)).toBe(true);
    expect(absorbed(menu)).toBe(true);
    const items = list.row("clock").querySelectorAll('[role="menuitem"]');
    expect(Array.from(items, (item) => item.textContent)).toEqual(["Hide clock", "Logs"]);
    expect(
      list.row("clock").querySelector(".sh-dropdown [role='menu']")?.getAttribute("aria-label"),
    ).toBe("Options");
    click(items[0]);
    expect(hide).toHaveBeenCalledTimes(1);
    expect(hide).toHaveBeenCalledWith("clock");
    expect(list.container.querySelector('[role="menu"]')).toBeNull();
    expect(moveTo).toHaveBeenLastCalledWith(list.target("clock"));
  });

  it("gives focus to the next row when an entry takes its row out of the list", () => {
    const moveTo = vi.fn(() => true);
    let list: ReturnType<typeof drawn> | null = null;
    const hide = (id: string) =>
      list?.rerender(
        withProvider(
          <ShPluginList {...list.props} plugins={PLUGINS.filter((p) => p.id !== id)} />,
          list.ui,
        ),
      );
    list = drawn(
      { menu: (id) => [{ id: "hide", label: "Hide", onSelect: () => hide(id) }] },
      moveTo,
    );
    const next = list.target("clock");
    list.send("notes", "onButtonDown", press(MENU));
    click(list.row("notes").querySelector('[role="menuitem"]'));
    expect(list.container.querySelector('[data-sh-reorder-row="notes"]')).toBeNull();
    expect(moveTo).toHaveBeenLastCalledWith(next);
  });

  it("opens no menu by itself on a row that comes back after its own menu took it out", () => {
    let list: ReturnType<typeof drawn> | null = null;
    const show = (plugins: typeof PLUGINS) =>
      list?.rerender(withProvider(<ShPluginList {...list.props} plugins={plugins} />, list.ui));
    list = drawn({
      menu: (id) => [
        { id: "hide", label: "Hide", onSelect: () => show(PLUGINS.filter((p) => p.id !== id)) },
      ],
    });
    list.send("notes", "onButtonDown", press(MENU));
    click(list.row("notes").querySelector('[role="menuitem"]'));
    expect(list.container.querySelector('[data-sh-reorder-row="notes"]')).toBeNull();
    show(PLUGINS);
    expect(list.row("notes")).not.toBeNull();
    expect(list.container.querySelector('[role="menu"]')).toBeNull();
  });

  it("picks the row up from a menu entry that grabs, as X does", () => {
    const list = drawn({
      menu: (_id, grab) => [{ id: "reorder", label: "Reorder", onSelect: grab }],
    });
    list.send("radio", "onButtonDown", press(MENU));
    click(list.row("radio").querySelector('[role="menuitem"]'));
    expect(list.container.querySelector('[role="menu"]')).toBeNull();
    expect(list.row("radio").getAttribute("data-sh-grabbed")).toBe("true");
    list.send("radio", "onButtonDown", press(UP));
    list.send("radio", "onOKButton", press(A));
    expect(list.props.onReorder).toHaveBeenCalledWith(["notes", "radio", "clock"]);
  });

  it("does nothing on ≡ without a menu", () => {
    const list = drawn();
    const menu = press(MENU);
    expect(list.send("notes", "onButtonDown", menu)).toBe(false);
    expect(list.inputs(list.target("notes")).onMenuActionDescription).toBeUndefined();
  });
});
