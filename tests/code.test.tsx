import { readFileSync, readdirSync } from "node:fs";
import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as library from "../src";
import * as entry from "../src/code";
import { ShCodeBlock, ShCopyButton } from "../src/code";
import { click, createMockFocusable, key, render, withProvider } from "./helpers";
import type { Recorded } from "./helpers";

const TEXTS = { copy: "Copy", done: "Copied", failed: "Could not copy" };

// A copy whose answer the test gives.
function pending() {
  let settle: { resolve: (v: unknown) => void; reject: (e: unknown) => void } | undefined;
  const copy = vi.fn(
    (_text: string) =>
      new Promise((resolve, reject) => {
        settle = { resolve, reject };
      }),
  );
  const answer = async (how: "resolve" | "reject", value?: unknown) => {
    await act(async () => {
      settle?.[how](value);
    });
  };
  return { copy, answer };
}

const button = (c: Element) => c.querySelector(".sh-copy .sh-btn") as HTMLElement;

afterEach(() => vi.restoreAllMocks());

describe("The code entry", () => {
  it("offers its two pieces on their own entry and schedules nothing", () => {
    expect(Object.keys(entry).sort()).toEqual(["ShCodeBlock", "ShCopyButton"]);
    for (const name of Object.keys(entry)) expect(name in library, name).toBe(false);
    for (const file of readdirSync("src/code")) {
      const source = readFileSync(`src/code/${file}`, "utf8");
      expect(source, file).not.toMatch(/setTimeout|setInterval|requestAnimationFrame/);
    }
  });
});

describe("Copy button", () => {
  it("passes the text once and is busy until the copy answers", async () => {
    const { copy, answer } = pending();
    const { container } = render(
      withProvider(<ShCopyButton text="shps send deck" copy={copy} texts={TEXTS} />),
    );
    expect(button(container).textContent).toBe("Copy");
    click(button(container));
    click(button(container));
    expect(copy).toHaveBeenCalledTimes(1);
    expect(copy).toHaveBeenCalledWith("shps send deck");
    expect(button(container).getAttribute("aria-busy")).toBe("true");
    await answer("resolve");
    expect(button(container).textContent).toBe("✓Copied");
    expect(container.querySelector("[role='status']")?.textContent).toBe("Copied");
  });

  it("says it failed on a rejection, a false and a refusal", async () => {
    for (const [how, value] of [
      ["reject", new Error("no")],
      ["resolve", false],
      ["resolve", { ok: false, reason: "not-activated" }],
    ] as const) {
      const { copy, answer } = pending();
      const { container, unmount } = render(
        withProvider(<ShCopyButton text="x" copy={copy} texts={TEXTS} />),
      );
      click(button(container));
      await answer(how, value);
      expect(container.querySelector(".sh-copy")?.getAttribute("data-sh-answer")).toBe("failed");
      expect(button(container).textContent).toContain("Could not copy");
      unmount();
    }
  });

  it("keeps the answer until the focus leaves or the text changes", async () => {
    const copy = vi.fn(() => Promise.resolve({ ok: true }));
    const view = render(withProvider(<ShCopyButton text="one" copy={copy} texts={TEXTS} />));
    click(button(view.container));
    await act(async () => {});
    expect(button(view.container).textContent).toContain("Copied");
    act(() => button(view.container).dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    expect(button(view.container).textContent).toBe("Copy");

    click(button(view.container));
    await act(async () => {});
    view.rerender(withProvider(<ShCopyButton text="two" copy={copy} texts={TEXTS} />));
    expect(button(view.container).textContent).toBe("Copy");
  });

  it("draws the icon alone in the square shape, named by its label or its answer", async () => {
    const copy = vi.fn(() => Promise.resolve());
    const { container } = render(
      withProvider(<ShCopyButton text="x" copy={copy} texts={TEXTS} shape="square" />),
    );
    expect(button(container).getAttribute("aria-label")).toBe("Copy");
    expect(button(container).querySelector(".sh-icon")).not.toBeNull();
    click(button(container));
    await act(async () => {});
    expect(button(container).getAttribute("aria-label")).toBe("Copied");
  });
});

describe("Code block", () => {
  const CODE = '{\n  "theme": "dark",\n    "size": 2\n}';

  function overflowing(tall: boolean) {
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(tall ? 400 : 100);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(100);
  }

  it("keeps the text's spaces and lines, under a head with its title and copy button", () => {
    const { container } = render(
      withProvider(
        <ShCodeBlock
          code={CODE}
          title="settings.json"
          copy={() => Promise.resolve()}
          texts={TEXTS}
        />,
      ),
    );
    expect(container.querySelector("pre code")?.textContent).toBe(CODE);
    expect(container.querySelector(".sh-code__title")?.textContent).toBe("settings.json");
    expect(container.querySelector(".sh-code")?.getAttribute("aria-label")).toBe("settings.json");
    expect(container.querySelector(".sh-code__head .sh-copy")).not.toBeNull();
  });

  it("has no head without a title or a copy, and wraps when asked", () => {
    const { container } = render(withProvider(<ShCodeBlock code={CODE} label="Config" wrap />));
    expect(container.querySelector(".sh-code__head")).toBeNull();
    expect(container.querySelector(".sh-code")?.getAttribute("aria-label")).toBe("Config");
    expect(container.querySelector(".sh-code__body")?.getAttribute("data-sh-wrap")).toBe("true");
  });

  it("is a focus stop only when its text does not fit", () => {
    overflowing(false);
    const short = render(withProvider(<ShCodeBlock code={CODE} label="a" />)).container;
    expect(short.querySelector(".sh-code__body")?.hasAttribute("tabindex")).toBe(false);
    overflowing(true);
    const tall = render(withProvider(<ShCodeBlock code={CODE} label="b" />)).container;
    expect(tall.querySelector(".sh-code__body")?.getAttribute("tabindex")).toBe("0");
  });

  it("scrolls by a line with up and down and passes the press on at either end", () => {
    overflowing(true);
    const top = vi.spyOn(HTMLElement.prototype, "scrollTop", "get").mockReturnValue(0);
    const set = vi.spyOn(HTMLElement.prototype, "scrollTop", "set");
    const { container } = render(withProvider(<ShCodeBlock code={CODE} label="a" />));
    const body = container.querySelector(".sh-code__body");
    expect(key(body, "ArrowUp").defaultPrevented).toBe(false);
    expect(key(body, "ArrowDown").defaultPrevented).toBe(true);
    expect(set).toHaveBeenLastCalledWith(20);
    top.mockReturnValue(300);
    expect(key(body, "ArrowDown").defaultPrevented).toBe(false);
    expect(key(body, "ArrowUp").defaultPrevented).toBe(true);
  });

  it("copies from the body with SECONDARY and its footer text, shown on the head's button", async () => {
    overflowing(true);
    const copy = vi.fn(() => Promise.resolve());
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(<ShCodeBlock code={CODE} title="a.json" copy={copy} texts={TEXTS} />, {
        focus: { FocusTarget: MockFocusable },
      }),
    );
    const body = [...calls]
      .reverse()
      .find((c: Recorded) => String(c.className).includes("sh-code__body"));
    expect(body?.onSecondaryActionDescription).toBe("Copy");
    await act(async () => (body?.onSecondaryButton as () => void)());
    expect(copy).toHaveBeenCalledWith(CODE);
    expect(button(container).getAttribute("aria-label")).toBe("Copied");
  });
});
