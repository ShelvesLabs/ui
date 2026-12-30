import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ShButton,
  ShCollapsible,
  ShDropdownRow,
  ShProvider,
  ShQamHeader,
  ShRow,
  ShSection,
  ShSliderRow,
  ShTag,
  ShTextField,
  ShToggleRow,
} from "../src";
import type { HostUiPort, ShClientLook } from "../src";
import { libraryCss } from "../src/css-text";
import { ShOrnamentLine, readShSymbols } from "../src/ornaments";
import type { ShSymbols } from "../src/ornaments";
import { readCss, render } from "./helpers";

const noop = () => undefined;
const THEME = ":root { --sh-accent: rgb(1, 2, 3); }\n.sh-row { background: rgb(4, 5, 6); }";

function themed(text: string) {
  const sheet = document.createElement("style");
  sheet.textContent = text;
  document.head.append(sheet);
  return () => sheet.remove();
}

// A port whose client look changes while its pieces are on screen.
function lookPort() {
  let heard: (look: ShClientLook) => void = noop;
  const ui: HostUiPort = {
    clientLook: {
      read: () => ({}),
      subscribe(listener) {
        heard = listener;
        return noop;
      },
    },
  };
  return { ui, tell: (look: ShClientLook) => act(() => heard(look)) };
}

function Panel({ onMount }: { onMount: () => void }) {
  const [text, setText] = useState(() => {
    onMount();
    return "draft";
  });
  return (
    <ShSection title="Network">
      <ShRow label="Wi-Fi" onActivate={noop} />
      <ShTextField id="name" label="Name" value={text} onChange={setText} />
    </ShSection>
  );
}

describe("A theme that comes and goes", () => {
  it("keeps every piece, its text and its focus, and gives the tokens back", () => {
    const { ui, tell } = lookPort();
    const onMount = vi.fn();
    const { container } = render(
      <ShProvider pluginId="test-plugin" ui={ui} css={libraryCss} surface="qam">
        <Panel onMount={onMount} />
      </ShProvider>,
    );
    const root = container.querySelector("[data-sh-plugin]") as HTMLElement;
    const row = container.querySelector(".sh-row") as HTMLElement;
    const input = container.querySelector("input") as HTMLInputElement;
    const accent = () => getComputedStyle(document.documentElement).getPropertyValue("--sh-accent");
    const before = { style: root.getAttribute("style"), accent: accent() };
    act(() => input.focus());

    const takeOff = themed(THEME);
    tell({ accent: "rgb(1, 2, 3)", radius: "9px" });
    expect(accent().trim()).toBe("rgb(1, 2, 3)");
    expect(getComputedStyle(row).background).toContain("rgb(4, 5, 6)");
    expect(root.style.getPropertyValue("--sh-corner")).toBe("9px");

    takeOff();
    tell({});
    expect(accent()).toBe(before.accent);
    expect(root.getAttribute("style") ?? "").toBe(before.style ?? "");
    expect(container.querySelector(".sh-row")).toBe(row);
    expect(document.activeElement).toBe(input);
    expect(input.value).toBe("draft");
    expect(onMount).toHaveBeenCalledTimes(1);
  });

  it("dresses the plugin's screens for an event and back, with nothing drawn anew", () => {
    const { ui, tell } = lookPort();
    const onMount = vi.fn();
    const symbols = readShSymbols(
      '<svg xmlns="http://www.w3.org/2000/svg"><symbol id="lamp"><path d="M0 0h9v9z"/></symbol></svg>',
    );
    const screen = (from: ShSymbols | null) => (
      <ShProvider pluginId="test-plugin" ui={ui} css={libraryCss} surface="qam">
        <ShQamHeader
          title={
            <ShOrnamentLine symbols={from} names={["lamp"]}>
              Weather
            </ShOrnamentLine>
          }
        />
        <Panel onMount={onMount} />
        <ShTag label="Event" filled />
      </ShProvider>
    );
    const { container, rerender } = render(screen(null));
    const root = container.querySelector("[data-sh-plugin]") as HTMLElement;
    const header = container.querySelector("h2") as HTMLElement;
    const input = container.querySelector("input") as HTMLInputElement;
    const drawn = () => container.innerHTML;
    const color = () => getComputedStyle(root).getPropertyValue("--sh-title-color").trim();
    act(() => input.focus());
    const before = drawn();

    for (let time = 0; time < 2; time++) {
      const takeOff = themed('[data-sh-plugin="test-plugin"] { --sh-title-color: #f2d24a; }');
      rerender(screen(symbols));
      tell({ accent: "rgb(1, 2, 3)" });
      expect(color()).toBe("#f2d24a");
      expect(container.querySelectorAll("svg.sh-ornament")).toHaveLength(1);
      expect(document.activeElement).toBe(input);

      takeOff();
      rerender(screen(null));
      tell({});
      expect(color()).toBe("");
      expect(drawn().replace(' style=""', "")).toBe(before);
      expect(container.querySelector("h2")).toBe(header);
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe("draft");
    }
    expect(onMount).toHaveBeenCalledTimes(1);
  });

  it("leaves the document as it was once the root goes", () => {
    const state = () => [
      document.head.innerHTML,
      document.body.innerHTML,
      document.documentElement.getAttributeNames(),
      document.body.getAttributeNames(),
    ];
    const before = state();
    const { container, unmount } = render(
      <ShProvider pluginId="test-plugin" css={libraryCss} surface="qam">
        <ShSection title="Network">
          <ShToggleRow label="Wi-Fi" checked onChange={noop} />
          <ShSliderRow label="Volume" value={4} min={0} max={10} onChange={noop} />
          <ShDropdownRow label="Order" options={[]} value="" menuTitle="Order" onChange={noop} />
          <ShButton onActivate={noop}>Check now</ShButton>
        </ShSection>
        <ShCollapsible title="More">
          <ShRow label="One" />
        </ShCollapsible>
      </ShProvider>,
    );
    const names = Array.from(container.querySelectorAll("[class]"), (el) =>
      Array.from(el.classList),
    ).flat();
    expect(names.length).toBeGreaterThan(20);
    expect(names.filter((name) => !name.startsWith("sh-"))).toEqual([]);
    unmount();
    expect(state()).toEqual(before);
  });

  it("names no class of the client's but the two that mark its focus", () => {
    const css = ["tokens.css", "base.css"].map(readCss).join("\n");
    const names = css.replace(/\/\*[\s\S]*?\*\/|"[^"]*"/g, "").match(/\.-?[a-z_][\w-]*/gi) ?? [];
    const others = new Set(names.filter((name) => !name.startsWith(".sh-")));
    expect([...others].sort()).toEqual([".gpfocus", ".gpfocuswithin"]);
  });
});
