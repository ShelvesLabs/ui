import { createElement } from "react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  ShButtonMark,
  ShCount,
  ShHairline,
  ShKey,
  ShProgress,
  ShRow,
  ShSpinner,
  ShStatusLine,
  ShTag,
  ensureStyles,
} from "../src";
import { ShBadge } from "../src";
import { ShNotificationEntry, ShToast, ShToastStack } from "../src";
import { createH, ensureStyles as vanillaEnsureStyles, h, shKit } from "../src/vanilla";
import { render, withProvider } from "./helpers";

// An element as a plain tree: tag, attributes as a sorted list, then its children (text kept).
type Tree = string | { tag: string; attrs: string[]; children: Tree[] };
function tree(node: Node): Tree {
  if (!(node instanceof Element)) return node.textContent ?? "";
  return {
    tag: node.tagName.toLowerCase(),
    attrs: Array.from(node.attributes, (a) => `${a.name}=${a.value}`).sort(),
    children: Array.from(node.childNodes, tree),
  };
}

describe("Vanilla", () => {
  it("builds DOM with classes, attributes, variables, listeners, children", () => {
    const onClick = vi.fn();
    const el = h(
      "div",
      {
        className: "sh-row",
        "data-sh-state": "ok",
        style: { "--sh-fill": "40%", color: "red", margin: null },
        onClick,
        hidden: false,
        tabIndex: 0,
      },
      "a",
      [h("b", null, 1), null, false],
    );
    expect(el.getAttribute("class")).toBe("sh-row");
    expect(el.getAttribute("data-sh-state")).toBe("ok");
    expect(el.getAttribute("tabindex")).toBe("0");
    expect(el.hasAttribute("hidden")).toBe(false);
    expect(el.style.getPropertyValue("--sh-fill")).toBe("40%");
    expect(el.style.color).toBe("red");
    expect(el.innerHTML).toBe("a<b>1</b>");
    el.click();
    expect(onClick).toHaveBeenCalled();
  });

  it("produces the same markup with h() and with React.createElement", () => {
    const options = {
      label: "Updates",
      description: "Automatic",
      indent: 1,
      dim: true,
      state: "warning" as const,
    };
    const dom = shKit(h).root(
      "example",
      { surface: "qam", density: "compact" },
      shKit(h).row(options),
    );
    const { container } = render(
      shKit(createElement).root(
        "example",
        { surface: "qam", density: "compact" },
        shKit(createElement).row(options),
      ),
    );
    expect(container.innerHTML).toBe(dom.outerHTML);
    expect(dom.getAttribute("data-sh-density")).toBe("compact");
    expect(dom.querySelector(".sh-row")?.getAttribute("data-sh-indent")).toBe("1");
  });

  it("renders a section header with its counter and state", () => {
    const header = shKit(h).sectionHeader({ title: "PLUGINS", count: 4, open: false });
    expect(header.getAttribute("aria-expanded")).toBe("false");
    expect(header.querySelector(".sh-count")?.textContent).toBe("4");
    expect(header.querySelector(".sh-collapsible__chevron")?.textContent).toBe("▼");
  });

  it("builds the progress bar like the component, held value included", () => {
    const kit = shKit(h);
    const cases = [
      { label: "Synced", value: 30, max: 120, valueText: "30 of 120" },
      { label: "Over", value: 150 },
      { label: "Syncing" },
    ];
    const { container } = render(
      withProvider(
        <>
          {cases.map((c) => (
            <ShProgress key={c.label} {...c} />
          ))}
        </>,
      ),
    );
    const bars = Array.from(container.querySelectorAll(".sh-progress"));
    cases.forEach((c, i) => expect(tree(kit.progress(c)), c.label).toEqual(tree(bars[i])));
  });

  it("builds in a second document with React's attribute names, and skips what is not a value", () => {
    const doc = document.implementation.createHTMLDocument("qam");
    const ref = vi.fn();
    const el = createH(doc)(
      "label",
      {
        htmlFor: "x",
        tabIndex: -1,
        hidden: true,
        style: "color: red",
        key: "k",
        ref,
        title: null,
        id: false,
      },
      0,
      [undefined, "a"],
    );
    expect(el.ownerDocument).toBe(doc);
    expect(el.getAttribute("for")).toBe("x");
    expect(el.getAttribute("tabindex")).toBe("-1");
    expect(el.getAttribute("hidden")).toBe("");
    expect(el.style.color).toBe("red");
    expect(["key", "title", "id"].some((name) => el.hasAttribute(name))).toBe(false);
    expect(ref).toHaveBeenCalledWith(el);
    expect(el.textContent).toBe("0a");
    expect(el.firstChild?.ownerDocument).toBe(doc);
    expect(h("p").ownerDocument).toBe(document);
  });

  const kit = shKit(h);
  const Icon = () => <svg data-icon="" />;
  const same = (dom: Node, react: ReactElement) => {
    const { container } = render(withProvider(react));
    expect(tree(dom)).toEqual(tree(container.querySelector(".sh-root")?.firstChild as Node));
  };
  const icon = () => h("svg", { "data-icon": "" });

  it.each([
    [
      "a row with every part",
      () =>
        kit.row({
          label: "Sources",
          description: "Two",
          icon: "i",
          control: "c",
          indent: 5,
          dim: true,
          selected: true,
          state: "ok",
        }),
      () => (
        <ShRow
          label="Sources"
          description="Two"
          icon="i"
          control="c"
          indent={5}
          dim
          selected
          state="ok"
        />
      ),
    ],
    [
      "a row with trailing targets",
      () => kit.row({ label: "Plugin", description: "1.0", after: h("span", null, "t") }),
      () => <ShRow label="Plugin" description="1.0" after={<span>t</span>} />,
    ],
    ["a tag", () => kit.tag("Beta", "info"), () => <ShTag label="Beta" tone="info" />],
    ["a filled tag", () => kit.tag("Event", "neutral", true), () => <ShTag label="Event" filled />],
    ["a count", () => kit.count(3, "accent"), () => <ShCount value={3} tone="accent" />],
    [
      "a badge",
      () => kit.badge("Verified", "verified"),
      () => <ShBadge kind="verified" label="Verified" />,
    ],
    [
      "an extension badge",
      () => kit.badge("Example", "extension", "Handled by Example"),
      () => <ShBadge kind="extension" label="Example" title="Handled by Example" />,
    ],
    [
      "a status line with its state said by the label",
      () => kit.statusLine({ state: "warning", label: "Update ready", detail: "23m" }),
      () => <ShStatusLine state="warning" label="Update ready" detail="23m" />,
    ],
    [
      "a status line with hidden state text",
      () => kit.statusLine({ state: "ok", label: h("b", null, "Fine"), stateText: "Up to date" }),
      () => <ShStatusLine state="ok" label={<b>Fine</b>} stateText="Up to date" />,
    ],
    [
      "a named loading ring",
      () => kit.spinner("Loading", "lg"),
      () => <ShSpinner label="Loading" size="lg" />,
    ],
    ["a hidden loading ring", () => kit.spinner(), () => <ShSpinner />],
    [
      "the smallest loading ring",
      () => kit.spinner(undefined, "xs"),
      () => <ShSpinner size="xs" />,
    ],
    ["a hairline", () => kit.hairline(), () => <ShHairline />],
    [
      "a thick, inset, vertical hairline",
      () => kit.hairline({ weight: "thick", inset: true, vertical: true }),
      () => <ShHairline weight="thick" inset vertical />,
    ],
    ["a key", () => kit.key("Ctrl"), () => <ShKey>Ctrl</ShKey>],
    [
      "a hidden button mark",
      () => kit.buttonMark("BUMPER_LEFT"),
      () => <ShButtonMark button="BUMPER_LEFT" />,
    ],
    [
      "a named button mark",
      () => kit.buttonMark("OK", "A button"),
      () => <ShButtonMark button="OK" label="A button" />,
    ],
    [
      "a toast",
      () =>
        kit.toast({
          icon: icon(),
          iconBg: "#2f6fd6",
          sender: "Game Notes",
          title: "Synced",
          body: "34 notes",
          announce: "From Game Notes",
        }),
      () => (
        <ShToast
          icon={<Icon />}
          iconBg="#2f6fd6"
          sender="Game Notes"
          title="Synced"
          body="34 notes"
          announce="From Game Notes"
        />
      ),
    ],
    [
      "a toast without a title",
      () => kit.toast({ icon: icon(), sender: "Game Notes", body: "34 notes" }),
      () => <ShToast icon={<Icon />} sender="Game Notes" body="34 notes" />,
    ],
    [
      "a toast stack",
      () =>
        kit.toastStack(
          { className: "layer", style: { right: "16px" } },
          kit.toast({ icon: icon(), sender: "A", body: "1" }),
        ),
      () => (
        <ShToastStack className="layer" style={{ right: "16px" }}>
          <ShToast icon={<Icon />} sender="A" body="1" />
        </ShToastStack>
      ),
    ],
  ] as const)("matches the component for %s", (_name, dom, component) => {
    same(dom(), component());
  });

  it("matches the component for a notification entry, apart from its dismiss button", () => {
    const parts = {
      sender: "Game Notes",
      body: "Folder missing",
      time: "17:38",
      notShown: "Not shown",
    };
    const entries = [{ ...parts, title: "Sync paused" }, { ...parts }];
    for (const entry of entries) {
      const dom = kit.notification({ ...entry, icon: icon(), iconBg: "#2f6fd6" });
      const { container } = render(
        withProvider(
          <ul>
            <ShNotificationEntry
              {...entry}
              icon={<Icon />}
              iconBg="#2f6fd6"
              onDismiss={() => undefined}
              dismissLabel="Dismiss"
            />
          </ul>,
        ),
      );
      const react = container.querySelector(".sh-notification") as HTMLElement;
      expect(dom.getAttribute("role")).toBe(react.getAttribute("role"));
      expect(dom.className).toBe(react.className);
      expect(tree(dom.firstChild as Node)).toEqual(tree(react.firstChild as Node));
    }
  });

  it("builds a button mark's drawing in the SVG namespace", () => {
    const mark = kit.buttonMark("STEAM");
    const svg = "http://www.w3.org/2000/svg";
    expect(mark.namespaceURI).toBe(svg);
    expect(mark.firstElementChild?.namespaceURI).toBe(svg);
    expect(mark.getAttribute("viewBox")).toBe("0 0 44 24");
    expect(h("div").namespaceURI).toBe("http://www.w3.org/1999/xhtml");
  });

  it("names the kit's dot as an image, with its label as tooltip", () => {
    const dot = kit.dot("danger", "Failing");
    expect(dot.getAttribute("role")).toBe("img");
    expect(dot.getAttribute("aria-label")).toBe("Failing");
    expect(dot.getAttribute("title")).toBe("Failing");
    expect(dot.getAttribute("data-sh-state")).toBe("danger");
  });

  it("refuses an extension badge without a title at type level", () => {
    // @ts-expect-error an extension badge names its format extension
    expect(() => kit.badge("Example", "extension")).not.toThrow();
  });

  it("is the one insertion function in both entries, and the DOM entry imports only shared types", () => {
    expect(vanillaEnsureStyles).toBe(ensureStyles);
    const source = readFileSync(resolve(process.cwd(), "src/vanilla/index.ts"), "utf8");
    const imports = Array.from(source.matchAll(/from "([^"]+)"/g), (m) => m[1]);
    expect(imports).toEqual(["../kernel", "../kernel"]);
    expect(source).not.toMatch(/setTimeout|setInterval|requestAnimationFrame/);
  });
});
