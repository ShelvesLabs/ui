import { describe, expect, it, vi } from "vitest";
import { ShActionGroup } from "../src";
import type { ShHeaderAction } from "../src";
import { BUTTON_CODES, click, createMockFocusable, readCss, render, withProvider } from "./helpers";

const actions = (act = () => undefined): ShHeaderAction[] => [
  { id: "add", icon: <svg />, label: "Add", onActivate: act },
  { id: "import", icon: <svg />, label: "Import", onActivate: act, disabled: true },
  { id: "export", icon: <svg />, label: "Export", onActivate: act, count: 2 },
];

describe("Action group", () => {
  it("draws square icon buttons by default, named by their labels", () => {
    const activate = vi.fn();
    const { container } = render(withProvider(<ShActionGroup actions={actions(activate)} />));
    const buttons = container.querySelectorAll(".sh-btn");
    expect([...buttons].map((b) => b.getAttribute("aria-label"))).toEqual([
      "Add",
      "Import",
      "Export",
    ]);
    expect([...buttons].every((b) => b.getAttribute("data-sh-shape") === "square")).toBe(true);
    click(buttons[0]);
    click(buttons[1]);
    expect(activate).toHaveBeenCalledTimes(1);
    expect(buttons[2].querySelector(".sh-count")?.textContent).toBe("2");
  });

  it("gives each square button its label as the footer text for A", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const ui = { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } };
    render(withProvider(<ShActionGroup actions={actions()} />, ui));
    const hints = calls
      .filter((c) => String(c.className).split(" ").includes("sh-btn"))
      .map((c) => c.onOKActionDescription);
    expect(hints.splice(-3)).toEqual(["Add", "Import", "Export"]);
  });

  it("shares the width as a toolbar, or narrows at a row's end", () => {
    const toolbar = render(withProvider(<ShActionGroup fill actions={actions()} />));
    const group = toolbar.container.querySelector(".sh-btn-group");
    expect(group?.getAttribute("data-sh-fill")).toBe("true");
    expect(group?.hasAttribute("data-sh-compact")).toBe(false);
    const row = render(withProvider(<ShActionGroup compact actions={actions()} />));
    expect(row.container.querySelector(".sh-btn-group")?.getAttribute("data-sh-compact")).toBe(
      "true",
    );
  });

  it("draws round buttons for a page header, and nothing without actions", () => {
    const { container } = render(
      withProvider(<ShActionGroup variant="round" actions={actions()} className="mine" />),
    );
    expect(container.querySelectorAll(".sh-circle-btn[data-sh-size='lg']")).toHaveLength(3);
    expect(container.querySelector(".sh-btn-group.mine")).not.toBeNull();
    const empty = render(withProvider(<ShActionGroup actions={[]} />));
    expect(empty.container.querySelector(".sh-btn-group")).toBeNull();
  });

  it("styles the toolbar and the row's end in the library's scope", () => {
    const base = readCss("base.css");
    expect(base).toContain(
      ":where([data-sh-plugin]) .sh-btn-group[data-sh-fill] > .sh-btn { flex: 1 1 0;",
    );
    expect(base).toContain(
      ".sh-btn-group[data-sh-compact] > .sh-btn { width: var(--sh-circle-sm);",
    );
  });
});
