import { useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ShBanner,
  ShButton,
  ShCollapsible,
  ShDropdownBox,
  ShFocusable,
  ShIconTile,
  ShMarkedIcon,
  ShRow,
  ShTextBlock,
  ShTextField,
  ShTextList,
  nameWithMark,
} from "../src";
import type { HostUiPort, ShChoiceOption, ShIconMark } from "../src";
import { BUTTON_CODES, click, createMockFocusable, readCss, render, withProvider } from "./helpers";
import type { Recorded } from "./helpers";

const host = () => {
  const { MockFocusable, calls } = createMockFocusable();
  const ui: HostUiPort = { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } };
  return { ui, calls };
};

describe("Dropdown box", () => {
  type Key = { field: string };
  const NAME: Key = { field: "name" };
  const PLAYED: Key = { field: "played" };
  const KEYS: ShChoiceOption<Key>[] = [
    { value: NAME, label: "Name", icon: <svg data-icon="" /> },
    { value: PLAYED, label: "Last played", description: "Most recent first" },
  ];

  it("picks options whose values are objects, by identity, reporting the option's own value", () => {
    const seen: Key[] = [];
    function Sort() {
      const [key, setKey] = useState(NAME);
      return (
        <ShDropdownBox
          options={KEYS}
          value={key}
          menuTitle="Sort by"
          width={180}
          onChange={(k) => {
            seen.push(k);
            setKey(k);
          }}
        />
      );
    }
    const { container } = render(withProvider(<Sort />));
    const box = container.querySelector<HTMLElement>(".sh-dropdown-box");
    expect(box?.style.width).toBe("180px");
    expect(box?.getAttribute("aria-haspopup")).toBe("listbox");
    const named = (box?.getAttribute("aria-labelledby") ?? "")
      .split(" ")
      .map((id) => document.getElementById(id)?.textContent);
    expect(named).toEqual(["Sort by", "Name"]);
    click(box);
    const options = container.querySelectorAll("[role='option']");
    expect(options[0].getAttribute("aria-selected")).toBe("true");
    expect(options[0].querySelector(".sh-choice__icon [data-icon]")).not.toBeNull();
    click(options[1]);
    expect(seen).toEqual([PLAYED]);
    expect(seen[0]).toBe(PLAYED);
    expect(container.querySelector(".sh-dropdown-box__value")?.textContent).toBe("Last played");
  });

  it("shows numbers as text and leaves the icon out of the client's menu", () => {
    const opened: ReactElement[] = [];
    const ui: HostUiPort = {
      choice: {
        ActionMenu: (p: { children?: ReactNode }) => <div>{p.children}</div>,
        ActionMenuItem: (p: { children?: ReactNode }) => <span data-item="">{p.children}</span>,
        openMenu: (m: unknown) => void opened.push(m as ReactElement),
      },
    };
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <ShDropdownBox
          options={[
            { value: 1, label: "Jan", icon: <svg data-icon="" /> },
            { value: 2, label: "Feb" },
          ]}
          value={7}
          menuTitle="Month"
          onChange={onChange}
        />,
        ui,
      ),
    );
    expect(container.querySelector(".sh-dropdown-box__value")?.textContent).toBe("7");
    click(container.querySelector(".sh-dropdown-box"));
    const menu = render(opened[0]).container;
    expect(Array.from(menu.querySelectorAll("[data-item]"), (i) => i.innerHTML)).toEqual([
      "Jan",
      "Feb",
    ]);
  });

  it("opens nothing while disabled", () => {
    const { container } = render(
      withProvider(
        <ShDropdownBox
          options={KEYS}
          value={NAME}
          menuTitle="Sort by"
          disabled
          onChange={vi.fn()}
        />,
      ),
    );
    click(container.querySelector(".sh-dropdown-box"));
    expect(container.querySelector("[role='listbox']")).toBeNull();
    expect(container.querySelector(".sh-dropdown-box")?.getAttribute("aria-disabled")).toBe("true");
  });
});

describe("Footer texts and focus at mount", () => {
  it("hands footer texts by button to the client's names and its map of codes", () => {
    const { ui, calls } = host();
    render(
      withProvider(
        <ShFocusable
          className="probe"
          focusable
          okLabel="Open"
          cancelLabel="Back"
          secondaryLabel="Hide"
          menuLabel="Save"
          upLabel="Up"
          hints={{ BUMPER_LEFT: "Previous", TRIGGER_RIGHT: "Next page", SELECT: "Details" }}
        />,
        ui,
      ),
    );
    const props = calls.find((c) => c.className === "probe") as Recorded;
    expect(props).toMatchObject({
      onOKActionDescription: "Open",
      onCancelActionDescription: "Back",
      onSecondaryActionDescription: "Hide",
      onMenuActionDescription: "Save",
    });
    expect(props.actionDescriptionMap).toEqual({
      [BUTTON_CODES.BUMPER_LEFT]: "Previous",
      [BUTTON_CODES.TRIGGER_RIGHT]: "Next page",
      [BUTTON_CODES.SELECT]: "Details",
      [BUTTON_CODES.DIR_UP]: "Up",
    });
  });

  it("leaves out a hint for a button the port has no code for", () => {
    const { MockFocusable, calls } = createMockFocusable();
    render(
      withProvider(<ShFocusable className="probe" focusable hints={{ SELECT: "View" }} />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: { OK: 1 } },
      }),
    );
    expect((calls.find((c) => c.className === "probe") as Recorded).actionDescriptionMap).toBe(
      undefined,
    );
  });

  it("gives a button's and a row's footer text for A to the client", () => {
    const { ui, calls } = host();
    render(
      withProvider(
        <>
          <ShButton okLabel="Browse" onActivate={vi.fn()}>
            Browse
          </ShButton>
          <ShRow label="Library" okLabel="Open" onActivate={vi.fn()} />
          <ShRow label="Cache" okLabel="Clear" action={{ label: "Clear", onActivate: vi.fn() }} />
        </>,
        ui,
      ),
    );
    const texts = calls.map((c) => c.onOKActionDescription).filter(Boolean);
    expect(new Set(texts)).toEqual(new Set(["Browse", "Open", "Clear"]));
  });

  it("moves the focus once, after the first draw, to the stop that asks", () => {
    const moved: Element[] = [];
    const { ui } = host();
    const port: HostUiPort = {
      ...ui,
      focus: { ...ui.focus, moveTo: (e) => (moved.push(e), true) },
    };
    const draw = (label: string) =>
      withProvider(
        <>
          <ShButton onActivate={vi.fn()}>Cancel</ShButton>
          <ShButton autoFocus onActivate={vi.fn()}>
            {label}
          </ShButton>
          <ShTextField id="name" label="Name" value="" onChange={vi.fn()} autoFocus />
        </>,
        port,
      );
    const { rerender } = render(draw("Browse"));
    rerender(draw("Browse…"));
    expect(moved).toHaveLength(2);
    expect(moved[0].textContent).toBe("Browse…");
    expect(moved[1].classList.contains("sh-input")).toBe(true);
  });

  it("focuses the element itself in the fallback", () => {
    const { container } = render(
      withProvider(
        <ShButton autoFocus onActivate={vi.fn()}>
          Browse
        </ShButton>,
      ),
    );
    expect(document.activeElement).toBe(container.querySelector(".sh-btn"));
  });
});

describe("Collapsible with trailing targets", () => {
  it("puts the toggle and its targets in one horizontal group", () => {
    const { ui } = host();
    const refresh = vi.fn();
    const { container } = render(
      withProvider(
        <ShCollapsible
          title="Snapshots"
          after={
            <ShButton shape="square" ariaLabel="Refresh" onActivate={refresh}>
              R
            </ShButton>
          }
        >
          <p data-body="" />
        </ShCollapsible>,
        ui,
      ),
    );
    const header = container.querySelector(".sh-collapsible__header");
    expect(header?.getAttribute("data-flow")).toBe("row");
    expect(header?.getAttribute("data-focus-within-class")).toBe("sh-focus-within");
    click(container.querySelector("[aria-label='Refresh']"));
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(container.querySelector("[data-body]")).not.toBeNull();
    const main = container.querySelector(".sh-collapsible__main");
    expect(main?.getAttribute("aria-expanded")).toBe("true");
    click(main);
    expect(container.querySelector("[data-body]")).toBeNull();
  });

  it("shows the count only while closed when asked", () => {
    const { container } = render(
      withProvider(<ShCollapsible title="Rules" count={3} countOnlyClosed defaultOpen />),
    );
    expect(container.querySelector(".sh-count")).toBeNull();
    click(container.querySelector(".sh-collapsible__header"));
    expect(container.querySelector(".sh-count")?.textContent).toBe("3");
  });
});

describe("Reading text", () => {
  it("makes each block and item a stop without an action, in the text styles", () => {
    const { container } = render(
      withProvider(
        <>
          <ShTextBlock kind="heading">Getting started</ShTextBlock>
          <ShTextBlock kind="subheading">Shelves</ShTextBlock>
          <ShTextBlock>A shelf is a row of games.</ShTextBlock>
          <ShTextList items={["Add a shelf", "Pick its source"]} />
        </>,
      ),
    );
    const blocks = Array.from(container.querySelectorAll<HTMLElement>(".sh-text-block"));
    expect(blocks).toHaveLength(5);
    for (const block of blocks) {
      expect(block.tabIndex).toBe(0);
      expect(block.getAttribute("role")).toBeNull();
    }
    expect(blocks.slice(0, 3).map((b) => b.firstElementChild?.className)).toEqual([
      "sh-text-title",
      "sh-text-heading",
      "sh-text-body",
    ]);
    expect(blocks[0].querySelector("h2")).not.toBeNull();
    expect(
      container
        .querySelector("ul > li.sh-text-block .sh-text-list__bullet")
        ?.getAttribute("aria-hidden"),
    ).toBe("true");
  });

  it("joins the client's navigation as stops through the host", () => {
    const { ui, calls } = host();
    render(withProvider(<ShTextBlock>Read me</ShTextBlock>, ui));
    expect(typeof calls.find((c) => c.className === "sh-text-block")?.onActivate).toBe("function");
  });

  it("makes a banner a stop only when asked and without an action", () => {
    const { container } = render(
      withProvider(
        <>
          <ShBanner title="Tip" focusable>
            Hold L1 to move a shelf.
          </ShBanner>
          <ShBanner title="Update" focusable action={{ label: "Install", onActivate: vi.fn() }} />
          <ShBanner title="Plain" />
        </>,
      ),
    );
    const [tip, update, plain] = Array.from(container.querySelectorAll<HTMLElement>(".sh-banner"));
    expect(tip.tabIndex).toBe(0);
    expect(tip.getAttribute("role")).toBe("status");
    expect(update.hasAttribute("tabindex")).toBe(false);
    expect(plain.hasAttribute("tabindex")).toBe(false);
  });
});

describe("Icon tiles and marked icons", () => {
  it("draws a tile in each size, named or hidden, with its background", () => {
    const { container } = render(
      withProvider(
        <>
          <ShIconTile icon={<svg />} background="#2f6fd6" />
          <ShIconTile icon={<svg />} size="lg" label="Weather" />
        </>,
      ),
    );
    const [small, large] = Array.from(container.querySelectorAll<HTMLElement>(".sh-icon-tile"));
    expect(small.getAttribute("aria-hidden")).toBe("true");
    expect(small.hasAttribute("data-sh-size")).toBe(false);
    expect(small.style.getPropertyValue("--sh-icon-bg")).toBe("#2f6fd6");
    expect(large.getAttribute("data-sh-size")).toBe("lg");
    expect(large.getAttribute("role")).toBe("img");
    expect(large.getAttribute("aria-label")).toBe("Weather");
  });

  const draw = (props: Parameters<typeof ShMarkedIcon>[0]) =>
    render(withProvider(<ShMarkedIcon {...props} />)).container;
  const mark = (c: Element) => c.querySelector(".sh-marked-icon__mark");
  const hidden = (c: Element) => c.querySelector(".sh-sr-only")?.textContent;

  it("draws a state as its dot and says it in words", () => {
    for (const state of ["danger", "warning", "update", "off"] as const) {
      const c = draw({ icon: <svg />, size: "strip", mark: { state, label: `is ${state}` } });
      expect(mark(c)?.className).toContain("sh-dot");
      expect(mark(c)?.getAttribute("data-sh-state")).toBe(state);
      expect(mark(c)?.getAttribute("title")).toBe(`is ${state}`);
      expect(hidden(c)).toBe(`is ${state}`);
    }
  });

  it("counts up to its maximum, past it as the maximum and a plus", () => {
    const at = (count: number, size: "strip" | "tile", max?: number) =>
      mark(draw({ icon: <svg />, size, mark: { count, max, label: `${count} new` } }))?.textContent;
    expect([at(3, "strip"), at(12, "strip"), at(120, "tile"), at(12, "tile", 10)]).toEqual([
      "3",
      "9+",
      "99+",
      "10+",
    ]);
    expect(mark(draw({ icon: <svg />, mark: { count: 0, label: "none" } }))).toBeNull();
  });

  it("lets danger and warning win over a count, and tones the pill for update and off", () => {
    const with3 = (state: "danger" | "update") =>
      mark(draw({ icon: <svg />, size: "tile", mark: { state, count: 3, label: "x" } }));
    expect(with3("danger")?.className).toContain("sh-dot");
    expect(with3("update")?.className).toContain("sh-count");
    expect(with3("update")?.getAttribute("data-sh-tone")).toBe("update");
    expect(with3("update")?.textContent).toBe("3");
  });

  it("draws a short text of four characters at most, never on a row's icon", () => {
    const text = (t: string, size: "strip" | "icon") =>
      draw({ icon: <svg />, size, mark: { text: t, label: "New version" } });
    expect(mark(text("NEW", "strip"))?.textContent).toBe("NEW");
    const long = text("BETA2", "strip");
    expect(mark(long)).toBeNull();
    expect(hidden(long)).toBe("New version");
    expect(mark(text("NEW", "icon"))).toBeNull();
  });

  it("is the icon alone without a mark, and draws the tile at the tile size", () => {
    const bare = draw({ icon: <svg data-icon="" /> });
    expect(bare.querySelector(".sh-marked-icon__corner, .sh-sr-only")).toBeNull();
    const tile = draw({ icon: <svg />, size: "tile", background: "#123" });
    expect(tile.querySelector(".sh-marked-icon > .sh-icon-tile")).not.toBeNull();
  });

  it("cuts a tab's icon around a dot, keeping the icon element as the mark changes", () => {
    const tab = (mark?: Parameters<typeof ShMarkedIcon>[0]["mark"]) => (
      <ShMarkedIcon icon={<svg data-icon="" />} size="strip" mark={mark} labelInName />
    );
    const { container, rerender } = render(
      withProvider(tab({ state: "warning", label: "Safe mode" })),
    );
    const icon = container.querySelector("[data-icon]");
    const holder = () => container.querySelector(".sh-marked-icon > .sh-marked-icon__icon");
    expect(holder()?.hasAttribute("data-sh-cut")).toBe(true);
    expect(holder()?.firstElementChild).toBe(icon);
    rerender(withProvider(tab({ count: 3, label: "3 unread" })));
    expect(holder()?.hasAttribute("data-sh-cut")).toBe(false);
    expect(mark(container)?.textContent).toBe("3");
    rerender(withProvider(tab()));
    expect(container.querySelector(".sh-marked-icon__corner")).toBeNull();
    expect(container.querySelector("[data-icon]")).toBe(icon);
  });

  it("leaves the label to the tooltip when the tab's name says it", () => {
    const unread: ShIconMark = { count: 3, label: "3 unread" };
    const c = draw({ icon: <svg />, size: "strip", mark: unread, labelInName: true });
    expect(mark(c)?.getAttribute("title")).toBe("3 unread");
    expect(hidden(c)).toBeUndefined();
    expect(nameWithMark("Weather", unread)).toBe("Weather, 3 unread");
    expect(nameWithMark("Weather", null)).toBe("Weather");
    expect(nameWithMark("Weather")).toBe("Weather");
  });

  it("draws an update as a triangle and reads the corner in every radius token", () => {
    const base = readCss("base.css");
    const tokens = readCss("tokens.css");
    expect(base).toMatch(
      /\.sh-dot\[data-sh-state="update"\] \{[^}]*var\(--sh-update, var\(--sh-info\)\)[^}]*clip-path: polygon\(50% 0, 100% 100%, 0 100%\);/,
    );
    for (const name of ["xs", "card", "sm", "md", "lg"])
      expect(tokens).toMatch(new RegExp(`--sh-radius-${name}: var\\(--sh-corner, \\d+px\\);`));
    expect(tokens).toMatch(/--sh-toast-radius: var\(--sh-corner, 6px\);/);
    expect(tokens).toMatch(/--sh-radius-pill: 999px;/);
    expect(base).not.toMatch(/\.sh-dot[^{]*\{[^}]*--sh-radius/);
  });
});
