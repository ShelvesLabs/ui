import { describe, expect, it, vi } from "vitest";
import { act } from "react";
import {
  ShSidecarPanel,
  ShButton,
  ShCollapsible,
  ShColumns,
  ShInfoCard,
  ShItemCard,
  ShNavList,
  ShPageShell,
  ShPanelTitle,
  ShPillTabs,
  ShQamHeader,
  ShRow,
  ShSidecarTabs,
  ShTile,
  ShTileGrid,
  nextTabId,
} from "../src";
import type { ShPillTab } from "../src";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  press,
  readCss,
  render,
  withProvider,
} from "./helpers";
import type { Recorded } from "./helpers";

type ButtonHandler = (e: unknown) => boolean;
const bumperOf = (calls: Recorded[], className: string) =>
  [...calls].reverse().find((c) => String(c.className).split(" ").includes(className))
    ?.onButtonDown as ButtonHandler;

const noop = () => undefined;
const Icon = () => <svg data-icon="" />;
const TABS: ReadonlyArray<ShPillTab> = [
  { id: "general", label: "General", icon: <Icon /> },
  { id: "notebooks", label: "Notebooks", icon: <Icon /> },
  { id: "profiles", label: "Profiles", icon: <Icon /> },
];

describe("Navigation", () => {
  it("shows the count open and closed and unmounts closed content", () => {
    const { container } = render(
      withProvider(
        <ShCollapsible title="Plugins" count={4} countLabel="4 plugins">
          <ShRow label="Example Plugin" />
        </ShCollapsible>,
      ),
    );
    const header = container.querySelector(".sh-collapsible__header");
    const count = () => container.querySelector(".sh-count");
    expect(count()?.textContent).toBe("4");
    expect(count()?.getAttribute("aria-label")).toBe("4 plugins");
    expect(header?.getAttribute("aria-expanded")).toBe("true");
    expect(container.querySelector(".sh-collapsible__chevron")?.textContent).toBe("▲");
    expect(container.querySelector(".sh-collapsible__chevron")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(container.querySelector(".sh-row")).not.toBeNull();
    click(header);
    expect(header?.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelector(".sh-collapsible__chevron")?.textContent).toBe("▼");
    expect(container.querySelector(".sh-row")).toBeNull();
    expect(count()?.textContent).toBe("4");
  });

  it("marks the section's state before the chevron, inside the toggle, named in words", () => {
    const { container } = render(
      withProvider(
        <>
          <ShCollapsible title="Rules" status="ok" statusLabel="Valid">
            x
          </ShCollapsible>
          <ShCollapsible title="Filters" status="danger" statusLabel="Has errors" after={<i />}>
            y
          </ShCollapsible>
          <ShCollapsible title="Plain">z</ShCollapsible>
        </>,
      ),
    );
    const [ok, danger, plain] = Array.from(container.querySelectorAll(".sh-collapsible"));
    const mark = (section: Element) => section.querySelector(".sh-collapsible__status");
    expect(mark(ok)?.getAttribute("data-sh-state")).toBe("ok");
    expect(mark(ok)?.querySelector("[aria-hidden='true']")?.textContent).toBe("✓");
    expect(mark(ok)?.querySelector(".sh-sr-only")?.textContent).toBe("Valid");
    expect(mark(ok)?.nextElementSibling?.className).toBe("sh-collapsible__chevron");
    expect(mark(danger)?.closest(".sh-collapsible__main")).not.toBeNull();
    expect(mark(danger)?.textContent).toBe("✗Has errors");
    expect(mark(plain)).toBeNull();
  });

  it("draws its note after the rows, and none while closed", () => {
    const { container } = render(
      withProvider(
        <ShCollapsible title="History" note="Kept on this device.">
          <ShRow label="Storage" />
        </ShCollapsible>,
      ),
    );
    const note = () => container.querySelector(".sh-collapsible__content > .sh-collapsible__note");
    expect(note()?.textContent).toBe("Kept on this device.");
    expect(note()?.previousElementSibling?.classList.contains("sh-row")).toBe(true);
    click(container.querySelector(".sh-collapsible__header"));
    expect(note()).toBeNull();
  });

  it("follows the open prop when controlled and reports toggles", () => {
    const onToggle = vi.fn();
    const { container, rerender } = render(
      withProvider(
        <ShCollapsible title="Configuration" open={false} onToggle={onToggle}>
          x
        </ShCollapsible>,
      ),
    );
    click(container.querySelector(".sh-collapsible__header"));
    expect(onToggle).toHaveBeenCalledWith(true);
    expect(container.querySelector(".sh-collapsible__content")).toBeNull();
    rerender(
      withProvider(
        <ShCollapsible title="Configuration" open onToggle={onToggle}>
          x
        </ShCollapsible>,
      ),
    );
    expect(container.querySelector(".sh-collapsible__content")).not.toBeNull();
  });

  it("labels every tab and draws its icon before the label", () => {
    const { container } = render(
      withProvider(
        <ShPillTabs tabs={TABS} active="notebooks" onChange={noop} ariaLabel="Sections" />,
      ),
    );
    expect(container.querySelector("[role='tablist']")?.getAttribute("aria-label")).toBe(
      "Sections",
    );
    const tabs = Array.from(container.querySelectorAll("button[role='tab']"));
    expect(tabs.map((t) => t.textContent)).toEqual(["General", "Notebooks", "Profiles"]);
    expect(tabs.map((t) => t.getAttribute("aria-selected"))).toEqual(["false", "true", "false"]);
    for (const tab of tabs) {
      expect(tab.hasAttribute("aria-label")).toBe(false);
      expect(tab.firstElementChild?.hasAttribute("data-icon")).toBe(true);
    }
  });

  it("draws a tab without an icon as its label alone", () => {
    const { container } = render(
      withProvider(
        <ShPillTabs tabs={[{ id: "all", label: "All" }]} active="all" onChange={noop} />,
      ),
    );
    const tab = container.querySelector("[role='tab']") as HTMLElement;
    expect(tab.children).toHaveLength(1);
    expect(tab.querySelector(".sh-pill-tab__label")?.textContent).toBe("All");
  });

  it("reports the activated tab and marks the new active one", () => {
    const onChange = vi.fn();
    const { container, rerender } = render(
      withProvider(<ShPillTabs tabs={TABS} active="general" onChange={onChange} />),
    );
    click(container.querySelectorAll("[role='tab']")[2]);
    expect(onChange).toHaveBeenCalledWith("profiles");
    rerender(withProvider(<ShPillTabs tabs={TABS} active="profiles" onChange={onChange} />));
    const selected = container.querySelectorAll("[role='tab'][aria-selected='true']");
    expect(Array.from(selected, (t) => t.textContent)).toEqual(["Profiles"]);
  });

  it("marks a page's body as centered only when asked", () => {
    const body = (centered?: boolean) =>
      render(
        withProvider(
          <ShPageShell title="Import" centered={centered}>
            <p>body</p>
          </ShPageShell>,
        ),
      ).container.querySelector(".sh-page__body");
    expect(body(true)?.getAttribute("data-sh-centered")).toBe("true");
    expect(body()?.hasAttribute("data-sh-centered")).toBe(false);
  });

  it("renders the page shell: back, heading, extra, actions, tabs, body", () => {
    const { container } = render(
      withProvider(
        <ShPageShell
          title="Settings"
          onBack={noop}
          backLabel="Back"
          headerExtra={<i data-extra="" />}
          actions={[{ id: "help", icon: <Icon />, label: "Help", onActivate: noop }]}
          tabs={<ShPillTabs tabs={TABS} active="general" onChange={noop} />}
          onBumper={() => true}
        >
          <p>body</p>
        </ShPageShell>,
      ),
    );
    const header = container.querySelector(".sh-page__header") as HTMLElement;
    const circles = Array.from(header.querySelectorAll(".sh-circle-btn[data-sh-size='lg']"));
    expect(circles.map((b) => b.getAttribute("aria-label"))).toEqual(["Back", "Help"]);
    expect(header.querySelector("h1.sh-page__title")?.textContent).toBe("Settings");
    expect(header.querySelector(".sh-page__extra [data-extra]")).not.toBeNull();
    expect(container.querySelector("nav.sh-page__tabs [role='tablist']")).not.toBeNull();
    expect(container.querySelector(".sh-page__body p")?.textContent).toBe("body");
  });

  it("starts a section closed on request, keeps a zero count, and references its content", () => {
    const { container } = render(
      withProvider(
        <>
          <ShCollapsible
            title="Closed"
            defaultOpen={false}
            count={0}
            extra={<b>ADVANCED</b>}
            icon="i"
          >
            <ShRow label="Inside" />
          </ShCollapsible>
          <ShCollapsible title="Box" variant="box">
            x
          </ShCollapsible>
          <ShCollapsible title="Flat">y</ShCollapsible>
        </>,
      ),
    );
    const [closed, box, flat] = Array.from(container.querySelectorAll(".sh-collapsible"));
    const header = closed.querySelector(".sh-collapsible__header") as HTMLElement;
    expect(header.getAttribute("aria-expanded")).toBe("false");
    expect(header.querySelector(".sh-count")?.textContent).toBe("0");
    expect(header.querySelector(".sh-collapsible__title b")?.textContent).toBe("ADVANCED");
    expect(header.querySelector(".sh-row__icon")?.textContent).toBe("i");
    expect(closed.querySelector(".sh-row")).toBeNull();
    click(header);
    const id = header.getAttribute("aria-controls");
    expect(id).toBeTruthy();
    expect(
      closed.querySelector(`#${CSS.escape(id as string)}`)?.querySelector(".sh-row"),
    ).not.toBeNull();
    expect(box.classList.contains("sh-collapsible--box")).toBe(true);
    expect(flat.classList.contains("sh-collapsible--box")).toBe(false);
    expect(flat.querySelector(".sh-count")).toBeNull();
  });

  it.each([
    ["forward", "general", 1, "notebooks"],
    ["backward", "notebooks", -1, "general"],
    ["wrapping forward at the end", "profiles", 1, "general"],
    ["wrapping backward at the start", "general", -1, "profiles"],
    ["from the first when the id is unknown", "missing", 1, "notebooks"],
  ] as const)("gives the next tab %s", (_name, active, dir, expected) => {
    expect(nextTabId(TABS, active, dir)).toBe(expected);
  });

  it("gives no next tab for an empty list", () => {
    expect(nextTabId([], "general", 1)).toBeUndefined();
  });

  it("draws the side tabs with a back button, counts and header actions", () => {
    const onBack = vi.fn();
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShSidecarTabs
            onBack={onBack}
            backLabel="Close"
            ariaLabel="Plugin"
            tabs={[
              { id: "log", label: "Log", count: 3 },
              { id: "about", label: "About", count: 0 },
            ]}
            active="log"
            onChange={onChange}
            actions={[{ id: "copy", icon: "c", label: "Copy", onActivate: noop }]}
          />
          <ShSidecarTabs tabs={[{ id: "log", label: "Log" }]} active="log" onChange={noop} />
        </>,
      ),
    );
    const [full, bare] = Array.from(container.querySelectorAll(".sh-sidecar-tabs"));
    const back = full.firstElementChild as HTMLElement;
    expect(back.getAttribute("aria-label")).toBe("Close");
    expect(back.getAttribute("data-sh-shape")).toBe("square");
    click(back);
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(full.querySelector("[role='tablist']")?.getAttribute("aria-label")).toBe("Plugin");
    const tabs = Array.from(full.querySelectorAll("[role='tab']"));
    expect(tabs.map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false"]);
    expect(tabs[0].querySelector(".sh-count")?.textContent).toBe("3");
    expect(tabs[0].querySelector(".sh-count")?.hasAttribute("data-sh-tone")).toBe(false);
    expect(tabs[1].querySelector(".sh-count")).toBeNull();
    click(tabs[1]);
    expect(onChange).toHaveBeenCalledWith("about");
    expect(full.querySelector(".sh-btn-group button")?.getAttribute("aria-label")).toBe("Copy");
    expect(bare.querySelector(".sh-btn, .sh-btn-group")).toBeNull();
  });

  it("marks unread tabs, closes one by X or its mark, and draws icon tabs between L1 and R1", () => {
    const onClose = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(
        <>
          <ShSidecarTabs
            tabs={[
              { id: "ana", label: "Ana", count: 2, unread: true, onClose: () => onClose("ana") },
              { id: "bo", label: "Bo" },
            ]}
            active="ana"
            onChange={noop}
            closeLabel="Close chat"
          />
          <ShSidecarTabs
            variant="icons"
            onBack={noop}
            backLabel="Back"
            tabs={[
              { id: "friends", label: "Friends", icon: <i /> },
              { id: "groups", label: "Groups", icon: <i /> },
            ]}
            active="friends"
            onChange={noop}
          />
        </>,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const [text, icons] = Array.from(container.querySelectorAll(".sh-sidecar-tabs"));
    const ana = text?.querySelector("[role='tab']");
    expect(ana?.getAttribute("data-sh-unread")).toBe("true");
    expect(ana?.querySelector(".sh-count")?.textContent).toBe("2");
    click(ana?.querySelector(".sh-tab__close") ?? null);
    const props = calls.find((c) => c.role === "tab") as Record<string, unknown>;
    expect(props.onSecondaryActionDescription).toBe("Close chat");
    (props.onSecondaryButton as () => void)();
    expect(onClose.mock.calls).toEqual([["ana"], ["ana"]]);
    expect(icons?.getAttribute("data-sh-variant")).toBe("icons");
    expect(icons?.querySelectorAll(".sh-sidecar-tabs__mark")).toHaveLength(2);
    expect(icons?.querySelector("[aria-label='Back']")).toBeNull();
    expect(icons?.querySelector(".sh-icon-tab .sh-sr-only")?.textContent).toBe("Friends");
  });

  it("puts the side panel's header above its tabs", () => {
    const { container } = render(
      withProvider(
        <ShSidecarPanel header={<p className="who">Ana</p>} tabs={<nav className="tabs" />}>
          <p>body</p>
        </ShSidecarPanel>,
      ),
    );
    const panel = container.querySelector(".sh-sidecar");
    expect(
      [...(panel?.querySelectorAll(".who, .tabs, .sh-sidecar__body") ?? [])].map(
        (e) => e.className,
      ),
    ).toEqual(["who", "tabs", "sh-sidecar__body"]);
  });

  it("makes the side panel's body one vertical group, inset only when asked", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const panels = (
      <>
        <ShSidecarPanel tabs={<nav />}>
          <p>bare</p>
        </ShSidecarPanel>
        <ShSidecarPanel tabs={<nav />} inset>
          <p>inset</p>
        </ShSidecarPanel>
      </>
    );
    const { container } = render(withProvider(panels));
    const [bare, inset] = Array.from(container.querySelectorAll(".sh-sidecar__body"));
    expect(bare?.getAttribute("role")).toBe("group");
    expect(bare?.classList.contains("sh-sidecar__body--inset")).toBe(false);
    expect(inset?.classList.contains("sh-sidecar__body--inset")).toBe(true);
    render(
      withProvider(panels, { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } }),
    );
    const bodies = calls.filter((c) => String(c.className).startsWith("sh-sidecar__body"));
    expect(bodies.map((c) => c["flow-children"])).toEqual(["column", "column"]);
    expect(readCss("base.css")).toMatch(
      /\.sh-sidecar__body--inset \{ padding-inline: var\(--sh-pad-x\); \}/,
    );
  });

  it("brings the active side tab into view when it changes", () => {
    const seen: string[] = [];
    // jsdom has no scrollIntoView, so the test lends one for its own length.
    HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
      seen.push(this.textContent ?? "");
    };
    const tabs = [
      { id: "plugin", label: "Plugin" },
      { id: "notifications", label: "Notifications" },
      { id: "logs", label: "Logs" },
    ];
    const strip = (active: string) =>
      withProvider(<ShSidecarTabs tabs={tabs} active={active} onChange={noop} />);
    const { rerender } = render(strip("plugin"));
    rerender(strip("logs"));
    delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
    expect(seen).toEqual(["Plugin", "Logs"]);
  });

  it("draws the Quick Access header with its title, actions and content", () => {
    const { container } = render(
      withProvider(
        <ShQamHeader
          title="Game Notes"
          actions={[{ id: "s", icon: "s", label: "Settings", onActivate: noop }]}
        >
          <p>under</p>
        </ShQamHeader>,
      ),
    );
    const header = container.querySelector("header.sh-qam-header") as HTMLElement;
    expect(header.querySelector("h2")?.textContent).toBe("Game Notes");
    expect(header.querySelector(".sh-qam-header__top button")?.getAttribute("aria-label")).toBe(
      "Settings",
    );
    expect(header.lastElementChild?.tagName).toBe("P");
  });

  it("puts the strip between the header and the tabs, and draws none without one", () => {
    const { container } = render(
      withProvider(
        <>
          <ShPageShell title="Editor" strip={<i>preview</i>} tabs={<span>tabs</span>}>
            body
          </ShPageShell>
          <ShPageShell title="Plain">body</ShPageShell>
        </>,
      ),
    );
    const [withStrip, plain] = Array.from(container.querySelectorAll(".sh-page"));
    expect(Array.from(withStrip.children, (c) => c.className)).toEqual([
      "sh-page__header",
      "sh-page__strip",
      "sh-page__tabs",
      "sh-page__body",
    ]);
    expect(plain.querySelector(".sh-page__strip, .sh-page__tabs")).toBeNull();
  });

  it("keeps the header, strip and tabs together at the top with the fixed-top option", () => {
    const { container } = render(
      withProvider(
        <ShPageShell title="Editor" fixedTop strip={<i>preview</i>} tabs={<span>tabs</span>}>
          body
        </ShPageShell>,
      ),
    );
    const page = container.querySelector(".sh-page") as Element;
    expect(Array.from(page.children, (c) => c.className)).toEqual([
      "sh-page__top",
      "sh-page__body",
    ]);
    expect(Array.from(page.children[0].children, (c) => c.className)).toEqual([
      "sh-page__header",
      "sh-page__strip",
      "sh-page__tabs",
    ]);
    const css = readCss("base.css");
    expect(css).toMatch(
      /\.sh-page__top \{ position: sticky; top: 0;[^}]*background: var\(--sh-ground-sides, var\(--sh-look-page-bg, var\(--sh-page-bg\)\)\)/,
    );
    expect(css).toMatch(/\.sh-page__top > \.sh-page__strip \{ position: static; \}/);
    expect(css).toMatch(/\.sh-page__strip \{ position: sticky; top: 0;/);
  });

  it("reads columns left then right, and draws one column without a right side", () => {
    const { container } = render(
      withProvider(
        <>
          <ShColumns left="L" right="R" />
          <ShColumns left="only" />
        </>,
      ),
    );
    const [both, single] = Array.from(container.querySelectorAll(".sh-columns"));
    expect(Array.from(both.children, (c) => c.textContent)).toEqual(["L", "R"]);
    expect(single.querySelectorAll(".sh-column")).toHaveLength(1);
  });

  it("moves through a column top to bottom and to the other one where it sits", () => {
    const { MockFocusable, calls } = createMockFocusable();
    render(
      withProvider(<ShColumns left={<ShRow label="A" />} right={<ShRow label="B" />} />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      }),
    );
    const flowOf = (name: string) =>
      calls.filter((c) => c.className === name).map((c) => c["flow-children"]);
    expect(flowOf("sh-columns")).toEqual(["grid"]);
    expect(flowOf("sh-column")).toEqual(["column", "column"]);
  });

  it("draws an item card as a group with a stop of its own, meta and actions", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShItemCard
            icon={<i data-icon="" />}
            title="Notebook"
            tag={<b>NOTE</b>}
            subtitle="Synced"
            meta="2 h ago"
            actions={<button type="button">Edit</button>}
            selected
            dim
            onActivate={onActivate}
          />
          <ShItemCard title="Bare" />
        </>,
      ),
    );
    const [card, bare] = Array.from(container.querySelectorAll<HTMLElement>(".sh-item-card"));
    expect(card.getAttribute("data-sh-selected")).toBe("true");
    const title = card.querySelector(".sh-item-card__title") as HTMLElement;
    expect(title.firstElementChild?.className).toBe("sh-item-card__check");
    expect(title.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
    expect(card.getAttribute("data-sh-dim")).toBe("true");
    expect(card.querySelector(".sh-item-card__title b")?.textContent).toBe("NOTE");
    expect(card.querySelector(".sh-item-card__sub")?.textContent).toBe("Synced");
    expect(card.querySelector(".sh-item-card__meta")?.textContent).toBe("2 h ago");
    expect(card.querySelector(".sh-item-card__actions button")?.textContent).toBe("Edit");
    click(card.querySelector(".sh-item-card__main"));
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(bare.querySelector(".sh-item-card__main")?.getAttribute("tabindex")).toBe("0");
    expect(
      bare.querySelector(".sh-item-card__sub, .sh-item-card__meta, .sh-item-card__actions"),
    ).toBeNull();
  });

  it("draws tiles with art or an icon, a selected state, and no action when disabled", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <ShTileGrid label="Themes" minWidth={220}>
          <ShTile
            title="Dark"
            art="linear-gradient(red, blue)"
            icon="i"
            selected
            tag={<b>NEW</b>}
            description="Calm"
            onActivate={onActivate}
          />
          <ShTile title="Light" icon="i" iconBg="#fff" disabled onActivate={onActivate} />
          <ShTile title="Plain" />
        </ShTileGrid>,
      ),
    );
    const grid = container.querySelector(".sh-tile-grid") as HTMLElement;
    expect(grid.getAttribute("role")).toBe("group");
    expect(grid.getAttribute("aria-label")).toBe("Themes");
    expect(grid.style.getPropertyValue("--sh-tile-min")).toBe("220px");
    const [art, icon, plain] = Array.from(grid.querySelectorAll<HTMLElement>(".sh-tile"));
    expect(art.style.getPropertyValue("--sh-art")).toBe("linear-gradient(red, blue)");
    expect(art.querySelector(".sh-tile__art .sh-tile__icon")).not.toBeNull();
    expect(art.getAttribute("aria-pressed")).toBe("true");
    expect(art.getAttribute("data-sh-selected")).toBe("true");
    expect(art.querySelector(".sh-tile__head")?.firstElementChild?.className).toBe(
      "sh-tile__check",
    );
    expect(art.querySelector(".sh-tile__check")?.getAttribute("aria-hidden")).toBe("true");
    expect(art.querySelector(".sh-tile__head b")?.textContent).toBe("NEW");
    expect(art.querySelector(".sh-tile__desc")?.textContent).toBe("Calm");
    click(art);
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(icon.style.getPropertyValue("--sh-icon-bg")).toBe("#fff");
    expect(icon.querySelector(".sh-tile__art")).toBeNull();
    expect(icon.getAttribute("aria-disabled")).toBe("true");
    click(icon);
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(plain.hasAttribute("data-sh-selected")).toBe(false);
    expect(plain.querySelector(".sh-tile__check")).toBeNull();
    const bare = render(withProvider(<ShTileGrid>x</ShTileGrid>));
    expect(bare.container.querySelector("[data-sh-fill]")).toBeNull();
    const filled = render(withProvider(<ShTileGrid fill>x</ShTileGrid>)).container;
    expect(filled.querySelector(".sh-tile-grid")?.getAttribute("data-sh-fill")).toBe("true");
    expect(bare.container.querySelector(".sh-tile-grid")?.hasAttribute("role")).toBe(false);
  });

  it("makes a tile grid one focus group laid out by its grid", () => {
    const { MockFocusable, calls } = createMockFocusable();
    render(
      withProvider(
        <ShTileGrid label="Themes">
          <ShTile title="Dark" onActivate={noop} />
        </ShTileGrid>,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const grid = calls.find((c) => c.className === "sh-tile-grid");
    expect(grid?.role).toBe("group");
    expect(grid?.["flow-children"]).toBeUndefined();
    expect(grid?.onActivate).toBeUndefined();
  });

  it("switches a page's tabs with the bumpers wherever focus is on the page", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onChange = vi.fn();
    const ui = { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } };
    const { rerender } = render(
      withProvider(
        <ShPageShell
          title="Settings"
          tabs={<ShPillTabs tabs={TABS} active="general" onChange={onChange} />}
        >
          <ShRow label="Inside" onActivate={noop} />
        </ShPageShell>,
        ui,
      ),
    );
    const right = press(BUTTON_CODES.BUMPER_RIGHT);
    act(() => void bumperOf(calls, "sh-page")(right.event));
    expect(onChange).toHaveBeenLastCalledWith("notebooks");
    expect(right.stop).toHaveBeenCalledTimes(1);
    act(() => void bumperOf(calls, "sh-page")(press(BUTTON_CODES.BUMPER_LEFT).event));
    expect(onChange).toHaveBeenLastCalledWith("profiles");

    const own = vi.fn(() => true);
    rerender(
      withProvider(
        <ShPageShell
          title="Settings"
          onBumper={own}
          tabs={<ShPillTabs tabs={TABS} active="general" onChange={onChange} />}
        >
          x
        </ShPageShell>,
        ui,
      ),
    );
    act(() => void bumperOf(calls, "sh-page")(press(BUTTON_CODES.BUMPER_RIGHT).event));
    expect(own).toHaveBeenCalledWith(1);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("switches a side panel's tabs with the bumpers and leaves a page without tabs alone", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onChange = vi.fn();
    const ui = { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } };
    render(
      withProvider(
        <>
          <ShSidecarPanel
            ariaLabel="Plugin"
            tabs={
              <ShSidecarTabs
                tabs={[
                  { id: "log", label: "Log" },
                  { id: "about", label: "About" },
                ]}
                active="log"
                onChange={onChange}
              />
            }
          >
            body
          </ShSidecarPanel>
          <ShPageShell title="Plain">x</ShPageShell>
        </>,
        ui,
      ),
    );
    act(() => void bumperOf(calls, "sh-sidecar")(press(BUTTON_CODES.BUMPER_RIGHT).event));
    expect(onChange).toHaveBeenCalledExactlyOnceWith("about");
    const plain = press(BUTTON_CODES.BUMPER_RIGHT);
    expect(bumperOf(calls, "sh-page")(plain.event)).toBe(false);
    expect(plain.stop).not.toHaveBeenCalled();
  });

  it("draws a navigation list with the selected item marked, and reports activations", () => {
    const onSelect = vi.fn();
    const { container } = render(
      withProvider(
        <ShNavList
          ariaLabel="Hub settings"
          items={[
            { id: "general", label: "General", icon: <Icon /> },
            { id: "hidden", label: "Hidden plugins", meta: "2" },
          ]}
          selected="hidden"
          onSelect={onSelect}
        />,
      ),
    );
    const list = container.querySelector("[role='tablist']") as HTMLElement;
    expect(list.className).toBe("sh-nav-list");
    expect(list.getAttribute("aria-label")).toBe("Hub settings");
    expect(list.getAttribute("aria-orientation")).toBe("vertical");
    const items = Array.from(list.querySelectorAll<HTMLElement>("button[role='tab']"));
    expect(items.map((i) => i.getAttribute("aria-selected"))).toEqual(["false", "true"]);
    expect(items[0].querySelector(".sh-nav-item__icon [data-icon]")).not.toBeNull();
    expect(items[0].querySelector(".sh-nav-item__meta")).toBeNull();
    expect(items[1].querySelector(".sh-nav-item__label")?.textContent).toBe("Hidden plugins");
    expect(items[1].querySelector(".sh-nav-item__meta")?.textContent).toBe("2");
    click(items[0]);
    expect(onSelect).toHaveBeenCalledWith("general");
  });

  it("lays a navigation list out as a column for the client", () => {
    const { MockFocusable, calls } = createMockFocusable();
    render(
      withProvider(
        <ShNavList ariaLabel="Places" items={[{ id: "a", label: "A" }]} onSelect={noop} />,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    expect(calls.find((c) => c.className === "sh-nav-list")?.["flow-children"]).toBe("column");
  });
});

describe("Panel title", () => {
  it("draws the name on one line and the controls after it", () => {
    const { container } = render(
      withProvider(
        <ShPanelTitle title="Weather Station">
          <ShButton shape="square" ariaLabel="Settings" onActivate={() => undefined} />
        </ShPanelTitle>,
      ),
    );
    const title = container.querySelector(".sh-panel-title");
    expect(title?.firstElementChild?.className).toBe("sh-panel-title__name");
    expect(title?.firstElementChild?.textContent).toBe("Weather Station");
    expect(title?.lastElementChild?.getAttribute("aria-label")).toBe("Settings");
  });
});

describe("Info card", () => {
  it("draws its title with the icon, then what it holds", () => {
    const { container } = render(
      withProvider(
        <ShInfoCard icon={<i />} title="Software">
          <ShRow label="System" />
        </ShInfoCard>,
      ),
    );
    const card = container.querySelector("section.sh-info-card");
    const [title, row] = Array.from(card?.children ?? []);
    expect(title.tagName).toBe("H3");
    expect(title.textContent).toBe("Software");
    expect(title.querySelector("i")).not.toBeNull();
    expect(row.classList.contains("sh-row")).toBe(true);
  });
});
