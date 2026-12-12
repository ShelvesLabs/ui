import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import * as library from "../src";
import * as entry from "../src/disclosure";
import { ShExpandableText, ShTree } from "../src/disclosure";
import type { ShTreeNode } from "../src/disclosure";
import { click, key, readCss, render, withProvider } from "./helpers";

describe("Disclosure", () => {
  it("offers its pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual(["ShExpandableText", "ShTree"]);
    for (const name of Object.keys(entry)) expect(name in library, name).toBe(false);
  });
});

describe("Tree", () => {
  const NODES: ShTreeNode[] = [
    {
      id: "games",
      label: "Games",
      meta: "2",
      children: [
        { id: "rpg", label: "RPG", children: [{ id: "hades", label: "Hades" }] },
        { id: "puzzle", label: "Puzzle" },
      ],
    },
    { id: "tools", label: "Tools" },
  ];

  function Folders(p: { onSelect?: (id: string) => void; open?: string[] }) {
    const [open, setOpen] = useState(p.open ?? []);
    return (
      <ShTree
        nodes={NODES}
        label="Folders"
        open={open}
        onOpenChange={setOpen}
        onSelect={p.onSelect}
        selected="puzzle"
      />
    );
  }

  const items = (c: HTMLElement) =>
    Array.from(c.querySelectorAll<HTMLElement>("[role='treeitem']"));
  const item = (c: HTMLElement, id: string) =>
    items(c).find((el) => el.dataset.shTreeId === id) as HTMLElement;

  it("shows the first level and the children of each open branch, a step in per level", () => {
    const { container } = render(withProvider(<Folders open={["games", "rpg"]} />));
    expect(container.querySelector(".sh-tree")?.getAttribute("role")).toBe("tree");
    expect(
      items(container).map((el) => [
        el.textContent,
        el.getAttribute("aria-level"),
        el.getAttribute("aria-posinset"),
        el.getAttribute("aria-setsize"),
        el.getAttribute("aria-expanded"),
        el.style.getPropertyValue("--sh-indent"),
      ]),
    ).toEqual([
      ["Games2", "1", "1", "2", "true", "0"],
      ["RPG", "2", "1", "2", "true", "1"],
      ["Hades", "3", "1", "1", null, "2"],
      ["Puzzle", "2", "2", "2", null, "1"],
      ["Tools", "1", "2", "2", null, "0"],
    ]);
  });

  it("opens with right, closes with left, and goes up to the parent with left", () => {
    const { container } = render(withProvider(<Folders />));
    expect(key(item(container, "games"), "ArrowLeft").defaultPrevented).toBe(false);
    key(item(container, "games"), "ArrowRight");
    expect(item(container, "games").getAttribute("aria-expanded")).toBe("true");
    expect(key(item(container, "games"), "ArrowRight").defaultPrevented).toBe(false);
    key(item(container, "puzzle"), "ArrowLeft");
    expect(document.activeElement).toBe(item(container, "games"));
    key(item(container, "games"), "ArrowLeft");
    expect(items(container)).toHaveLength(2);
  });

  it("opens a branch with A without a pick, and picks with A when it has one", () => {
    const { container } = render(withProvider(<Folders />));
    key(item(container, "games"), "Enter");
    expect(item(container, "puzzle")).toBeDefined();
    expect(item(container, "puzzle").getAttribute("aria-selected")).toBeNull();
    const onSelect = vi.fn();
    const { container: picking } = render(
      withProvider(<Folders onSelect={onSelect} open={["games"]} />),
    );
    key(item(picking, "games"), "Enter");
    expect(onSelect).toHaveBeenCalledWith("games");
    expect(item(picking, "puzzle").getAttribute("aria-selected")).toBe("true");
    expect(item(picking, "puzzle").dataset.shSelected).toBe("true");
    click(item(picking, "games").querySelector(".sh-tree__twist"));
    expect(items(picking)).toHaveLength(2);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});

describe("Expandable text", () => {
  const LONG = "A long description of a plugin that goes on for more lines than it is given.";

  it("shows its button only when the text is cut, and opens and cuts it again", () => {
    const heights = vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(120);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(60);
    const { container } = render(
      withProvider(
        <ShExpandableText lines={2} moreLabel="More" lessLabel="Less">
          {LONG}
        </ShExpandableText>,
      ),
    );
    const text = container.querySelector(".sh-expandable__text") as HTMLElement;
    const toggle = container.querySelector(".sh-expandable__toggle") as HTMLElement;
    expect(text.style.getPropertyValue("--sh-lines")).toBe("2");
    expect(toggle.getAttribute("aria-controls")).toBe(text.id);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    heights.mockReturnValue(60);
    click(toggle);
    expect(text.dataset.shOpen).toBe("true");
    expect(toggle.textContent).toBe("Less");
    click(toggle);
    expect(container.querySelector(".sh-expandable__toggle")).toBeNull();
    vi.restoreAllMocks();
  });

  it("cuts the closed text to its lines in the stylesheet, and leaves it whole open", () => {
    const base = readCss("base.css");
    expect(base).toMatch(/\.sh-expandable__text \{[^}]*-webkit-line-clamp: var\(--sh-lines\)/);
    expect(base).toMatch(/\.sh-expandable__text\[data-sh-open\] \{[^}]*-webkit-line-clamp: none/);
  });
});
