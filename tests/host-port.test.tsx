import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import {
  ShConfirm,
  ShDropdownRow,
  ShIndent,
  ShProvider,
  ShRow,
  ShToggleRow,
  ensureStyles,
  focusElement,
  isShRoot,
  openInHostModal,
  useSh,
} from "../src";
import type { HostUiPort } from "../src";
import { STYLES_ID, stylesId } from "../scripts/version.mjs";
import { click, otherDocument, render, stylesIn } from "./helpers";

const OWN = `style[data-sh-styles='${STYLES_ID}']`;
const texts = (selector: string) =>
  Array.from(document.querySelectorAll(selector), (el) => el.textContent);

// Local copy of the host contract's `ui` shape (members typed `unknown`), so this
// package checks structural compatibility without depending on the host package.
interface HostUiShape {
  focus: {
    FocusTarget: unknown;
    moveTo: (element: Element) => boolean;
    buttonCodes: unknown;
  };
  dialogs: {
    open: (dialog: unknown) => void;
    DialogFrame: unknown;
    ConfirmPrompt: unknown;
  };
  choice: {
    openMenu: (menu: unknown, target?: unknown) => void;
    ActionMenu: unknown;
    ActionMenuItem: unknown;
    Picker: unknown;
    PickerRow: unknown;
  };
  controls: {
    ActionButton: unknown;
    LabeledRow: unknown;
    ToggleRow: unknown;
    SliderRow: unknown;
    TextInput: unknown;
  };
  page: {
    ContentArea: unknown;
    ControlGroup: unknown;
    TabStrip: unknown;
  };
  feedback: {
    LoadingIndicator: unknown;
  };
  text: {
    RichText: unknown;
  };
  revisions?: Readonly<Record<string, number>>;
}

function Probe() {
  const { pluginId, ui, input } = useSh();
  return (
    <span
      data-probe={pluginId ?? "none"}
      data-has-focusable={ui.focus?.FocusTarget ? "yes" : "no"}
      data-input={input}
    />
  );
}

describe("Host port", () => {
  it("accepts the host contract's ui object as is", () => {
    expectTypeOf<HostUiShape>().toExtend<HostUiPort>();
    expectTypeOf<Record<string, never>>().toExtend<HostUiPort>();
  });

  it("gives a null plugin id, an empty port and the gamepad mode outside any root", () => {
    let seen: ReturnType<typeof useSh> | undefined;
    function Outside() {
      seen = useSh();
      return null;
    }
    render(<Outside />);
    expect(seen).toMatchObject({ pluginId: null, ui: {}, input: "gamepad" });
    expect(Object.keys(seen?.ui ?? {})).toEqual([]);
  });

  it("resets the nesting level at a root, and rows read the nearest level", () => {
    const { container } = render(
      <ShProvider pluginId="a">
        <ShIndent level={2}>
          <ShRow label="deep" />
          <ShProvider pluginId="b">
            <ShRow label="reset" />
          </ShProvider>
          <ShIndent level={1}>
            <ShRow label="nearest" />
          </ShIndent>
        </ShIndent>
      </ShProvider>,
    );
    const levels = Array.from(container.querySelectorAll(".sh-row"), (r) =>
      r.getAttribute("data-sh-indent"),
    );
    expect(levels).toEqual(["2", null, "1"]);
  });

  it("marks its root with the plugin id, surface and input mode", () => {
    const { container } = render(
      <ShProvider pluginId="example-plugin" surface="qam" input="pointer">
        <Probe />
      </ShProvider>,
    );
    const root = container.firstElementChild;
    expect(root?.getAttribute("data-sh-plugin")).toBe("example-plugin");
    expect(root?.getAttribute("data-sh-surface")).toBe("qam");
    expect(root?.getAttribute("data-sh-input")).toBe("pointer");
    expect(root?.classList.contains("sh-root")).toBe(true);
  });

  it("lets a nested provider scope a plugin, inheriting port and input", () => {
    const ui: HostUiPort = {
      focus: { FocusTarget: (p: { children?: React.ReactNode }) => <div>{p.children}</div> },
    };
    const { container } = render(
      <ShProvider pluginId="example" ui={ui} input="pointer">
        <Probe />
        <ShProvider pluginId="org.example.clock">
          <Probe />
        </ShProvider>
      </ShProvider>,
    );
    const probes = container.querySelectorAll("[data-probe]");
    expect(probes[0].getAttribute("data-probe")).toBe("example");
    expect(probes[1].getAttribute("data-probe")).toBe("org.example.clock");
    expect(probes[1].getAttribute("data-has-focusable")).toBe("yes");
    expect(probes[1].getAttribute("data-input")).toBe("pointer");
    expect(probes[1].closest("[data-sh-plugin]")?.getAttribute("data-sh-plugin")).toBe(
      "org.example.clock",
    );
  });

  it("marks the density only where one is set, and a nested root inherits it", () => {
    let inner: ReturnType<typeof useSh> | undefined;
    function Inner() {
      inner = useSh();
      return null;
    }
    const { container } = render(
      <div>
        <ShProvider pluginId="a">
          <Probe />
        </ShProvider>
        <ShProvider pluginId="example" density="compact">
          <ShProvider pluginId="org.example.clock">
            <Inner />
          </ShProvider>
          <ShProvider pluginId="org.example.wide" density="native" />
        </ShProvider>
      </div>,
    );
    const density = (id: string) =>
      container.querySelector(`[data-sh-plugin='${id}']`)?.getAttribute("data-sh-density");
    expect(density("a")).toBeNull();
    expect(density("example")).toBe("compact");
    expect(density("org.example.clock")).toBe("compact");
    expect(density("org.example.wide")).toBe("native");
    expect(inner?.density).toBe("compact");
  });

  it("inserts its CSS once per document, however many providers mount", () => {
    render(
      <>
        <ShProvider pluginId="a" css=".x{}" />
        <ShProvider pluginId="b" css=".x{}" />
      </>,
    );
    expect(texts(OWN)).toEqual([".x{}"]);
  });

  it("holds its CSS in the commit that mounts it, before the effects inside it run", () => {
    let seen: (string | null)[] = [];
    function Inside() {
      useEffect(() => {
        seen = texts(OWN);
      }, []);
      return null;
    }
    const { unmount } = render(
      <ShProvider pluginId="a" css=".x{}">
        <Inside />
      </ShProvider>,
    );
    expect(seen).toEqual([".x{}"]);
    unmount();
  });

  it("releases the stylesheet with its last holder, and when the text changes", () => {
    const first = render(<ShProvider pluginId="a" css=".x{}" />);
    const second = render(<ShProvider pluginId="b" css=".x{}" />);
    first.unmount();
    expect(texts(OWN)).toEqual([".x{}"]);
    second.rerender(<ShProvider pluginId="b" css=".y{}" />);
    expect(texts(OWN)).toEqual([".y{}"]);
    second.unmount();
    expect(texts(OWN)).toEqual([]);
  });

  it("marks the default id with the version and a hash of the rules", () => {
    const { version } = JSON.parse(readFileSync(resolve(process.cwd(), "package.json"), "utf8"));
    expect(STYLES_ID.startsWith(`sh-ui@${version}+`)).toBe(true);
    expect(STYLES_ID).toMatch(/\+[0-9a-f]{8}$/);
    expect(stylesId(version, ".a{}")).not.toBe(stylesId(version, ".b{}"));
    expect(stylesId(version, ".a{}")).toBe(stylesId(version, ".a{}"));
  });

  it("keeps two builds of one version with other rules on separate elements", () => {
    const first = ensureStyles(document, ".a{}", stylesId("1.0.0", ".a{}"));
    const second = ensureStyles(document, ".b{}", stylesId("1.0.0", ".b{}"));
    expect(second).not.toBe(first);
    expect(ensureStyles(document, ".a{}", stylesId("1.0.0", ".a{}"))).toBe(first);
    expect(texts("style[data-sh-styles^='sh-ui@1.0.0+']")).toEqual([".a{}", ".b{}"]);
    first.remove();
    second.remove();
  });

  it("leaves another version's element and one inserted on its own untouched", () => {
    const other = document.createElement("style");
    other.setAttribute("data-sh-styles", "sh-ui@older");
    other.textContent = ".x{}";
    const own = ensureStyles(document, ".y{}");
    document.head.appendChild(other);
    const { unmount } = render(
      <>
        <ShProvider pluginId="a" css=".x{}" />
        <ShProvider pluginId="b" css=".y{}" />
      </>,
    );
    expect(texts(OWN)).toEqual([".y{}", ".x{}"]);
    unmount();
    expect(texts("style[data-sh-styles='sh-ui@older']")).toEqual([".x{}"]);
    expect(texts(OWN)).toEqual([".y{}"]);
    expect(document.head.contains(own)).toBe(true);
    other.remove();
    own.remove();
  });

  it("holds the text a nested root inherits in the other document it is drawn in", () => {
    const main = otherDocument();
    const { unmount } = render(
      <ShProvider pluginId="a" css=".x{}">
        {createPortal(<ShProvider pluginId="b" />, main.container)}
      </ShProvider>,
    );
    expect(stylesIn(main.doc)).toEqual([".x{}"]);
    unmount();
    expect(stylesIn(main.doc)).toEqual([]);
  });

  it("holds the opening root's text where the host draws its dialog, until the dialog closes", () => {
    const main = otherDocument();
    let seen: (string | null)[] = [];
    function Inside() {
      useEffect(() => {
        seen = stylesIn(main.doc);
      }, []);
      return null;
    }
    const opened: React.ReactElement[] = [];
    const ui: HostUiPort = { dialogs: { open: (d) => void opened.push(d as React.ReactElement) } };
    function Opener() {
      const ctx = useSh();
      return (
        <button
          onClick={() => {
            openInHostModal(ctx, <Probe />, true);
            openInHostModal(ctx, <Inside />, false);
          }}
        />
      );
    }
    const { container } = render(
      <ShProvider pluginId="game-notes" css=".x{}" ui={ui}>
        <Opener />
      </ShProvider>,
    );
    click(container.querySelector("button"));
    main.show(opened[0]);
    expect(stylesIn(main.doc)).toEqual([]);
    main.show(opened[1]);
    expect(seen).toEqual([".x{}"]);
    main.close();
    expect(stylesIn(main.doc)).toEqual([]);
  });

  it("opens an element through the host's opener, wrapped as library markup unless it is the host's own", () => {
    const opened: React.ReactElement[] = [];
    const ui: HostUiPort = { dialogs: { open: (d) => void opened.push(d as React.ReactElement) } };
    const results: boolean[] = [];
    function Opener() {
      const ctx = useSh();
      return (
        <button
          onClick={() => {
            results.push(openInHostModal(ctx, <Probe />, false));
            results.push(openInHostModal(ctx, <Probe />, true));
          }}
        />
      );
    }
    const { container } = render(
      <ShProvider pluginId="game-notes" input="pointer" density="compact" ui={ui}>
        <Opener />
      </ShProvider>,
    );
    click(container.querySelector("button"));
    expect(results).toEqual([true, true]);
    const [wrapped, own] = opened.map((e) => render(e).container);
    const root = wrapped.querySelector("[data-sh-plugin='game-notes']");
    expect(root?.getAttribute("data-sh-surface")).toBe("modal");
    expect(root?.getAttribute("data-sh-input")).toBe("pointer");
    expect(root?.getAttribute("data-sh-density")).toBe("compact");
    expect(root?.querySelector("[data-probe='game-notes']")).not.toBeNull();
    expect(own.firstElementChild?.hasAttribute("data-sh-plugin")).toBe(false);
    expect(own.querySelector("[data-probe='game-notes']")).not.toBeNull();
  });

  it("tells the elements its roots draw, a dialog's root too", () => {
    const opened: React.ReactElement[] = [];
    const ui: HostUiPort = { dialogs: { open: (d) => void opened.push(d as React.ReactElement) } };
    function Opener() {
      const ctx = useSh();
      return <button onClick={() => void openInHostModal(ctx, <Probe />, false)} />;
    }
    const { container } = render(
      <ShProvider pluginId="game-notes" ui={ui}>
        <Opener />
      </ShProvider>,
    );
    click(container.querySelector("button"));
    const dialog = render(opened[0] as React.ReactElement).container;

    expect(isShRoot(container.firstElementChild as Element)).toBe(true);
    expect(isShRoot(dialog.firstElementChild as Element)).toBe(true);
    expect(isShRoot(container)).toBe(false);
    expect(isShRoot(container.querySelector("button") as Element)).toBe(false);
  });

  it("imports neither the DOM renderer nor the host package", () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory()
          ? files(resolve(dir, e.name))
          : /\.tsx?$/.test(e.name)
            ? [resolve(dir, e.name)]
            : [],
      );
    const sources = files(resolve(process.cwd(), "src"));
    expect(sources.length).toBeGreaterThan(20);
    for (const file of sources) {
      const imports = Array.from(
        readFileSync(file, "utf8").matchAll(/from\s+"([^"]+)"|import\("([^"]+)"\)/g),
        (m) => m[1] ?? m[2],
      );
      for (const name of imports) {
        expect(name, file).not.toMatch(/^react-dom(\/|$)|^@[^/]+\/host/);
      }
    }
  });

  it("reports false and shows nothing when the host has no modal opener", () => {
    let result: boolean | null = null;
    function Opener() {
      const ctx = useSh();
      return <button onClick={() => (result = openInHostModal(ctx, <Probe />, false))} />;
    }
    const { container } = render(
      <ShProvider pluginId="p">
        <Opener />
      </ShProvider>,
    );
    click(container.querySelector("button"));
    expect(result).toBe(false);
  });

  it("moves focus through the host's request, else through the element", () => {
    const el = document.createElement("button");
    document.body.append(el);
    const own = vi.spyOn(el, "focus");
    const seen: Element[] = [];
    // A host that takes it puts the document's focus there, without the element's own call.
    const takes = (e: Element) => (seen.push(e), HTMLElement.prototype.focus.call(e), true);
    const yes: HostUiPort = { focus: { moveTo: takes } };
    expect(focusElement(yes, el)).toBe(true);
    expect(seen).toEqual([el]);
    expect(own).not.toHaveBeenCalled();
    const ports: HostUiPort[] = [
      { focus: { moveTo: () => false } },
      {
        focus: {
          moveTo: () => {
            throw new Error("refused");
          },
        },
      },
      {},
    ];
    for (const port of ports) expect(focusElement(port, el)).toBe(true);
    expect(own).toHaveBeenCalledTimes(3);
    expect(focusElement(yes, null)).toBe(false);
    expect(seen).toHaveLength(1);
    el.remove();
  });

  it("gives the element its own focus when the host says it took it and the focus stayed away", () => {
    const card = document.createElement("button");
    const item = document.createElement("button");
    document.body.append(card, item);
    card.focus();
    const claims: HostUiPort = { focus: { moveTo: () => true } };
    expect(focusElement(claims, item)).toBe(true);
    expect(document.activeElement).toBe(item);
    card.remove();
    item.remove();
  });

  it("answers true through the element's own focus only when the focus is then on it", () => {
    const button = document.createElement("button");
    const plain = document.createElement("div");
    const holder = document.createElement("div");
    holder.tabIndex = -1;
    const inner = document.createElement("button");
    holder.append(inner);
    document.body.append(button, plain, holder);
    // A host that refuses, then the element's own focus.
    const no: HostUiPort = { focus: { moveTo: () => false } };
    expect(focusElement(no, button)).toBe(true);
    expect(document.activeElement).toBe(button);
    // An element that takes no focus leaves it where it was.
    expect(focusElement(no, plain)).toBe(false);
    expect(document.activeElement).toBe(button);
    // An element that is not in the document never takes it, not even through the host.
    const seen: Element[] = [];
    const yes: HostUiPort = { focus: { moveTo: (e) => (seen.push(e), true) } };
    const detached = document.createElement("button");
    expect(focusElement(yes, detached)).toBe(false);
    expect(focusElement({}, detached)).toBe(false);
    expect(seen).toHaveLength(0);
    // The focus on an element inside counts as on it.
    inner.focus();
    expect(focusElement({}, holder)).toBe(true);
    button.remove();
    plain.remove();
    holder.remove();
  });
});

describe("Outside a host", () => {
  it("draws the library's own pieces with an empty port and with a port missing members", () => {
    const ports: HostUiPort[] = [
      {},
      { focus: {}, dialogs: {}, choice: { ActionMenu: () => null } },
      { revisions: { "controls.ToggleRow": 2 } },
    ];
    for (const ui of ports) {
      const { container } = render(
        <ShProvider pluginId="outside" ui={ui}>
          <ShToggleRow label="Shelves on Home" checked onChange={() => undefined} />
          <ShDropdownRow
            label="Order"
            menuTitle="Order"
            value="a"
            options={[{ value: "a", label: "A" }]}
            onChange={() => undefined}
          />
          <ShConfirm
            title="Delete?"
            confirmLabel="Delete"
            cancelLabel="Keep"
            onConfirm={() => {}}
          />
        </ShProvider>,
      );
      expect(container.querySelector(".sh-row[role='switch']")?.getAttribute("tabindex")).toBe("0");
      click(container.querySelectorAll(".sh-row")[1]);
      expect(container.querySelector("[role='listbox']")).not.toBeNull();
      expect(container.querySelector(".sh-confirm")).not.toBeNull();
    }
  });
});
