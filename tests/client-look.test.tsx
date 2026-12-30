import { act } from "react";
import type { CSSProperties } from "react";
import { describe, expect, it, vi } from "vitest";
import { ShProvider } from "../src";
import type { HostUiPort, ShClientLook, ShClientLookSource } from "../src";
import { ShNewBadge } from "../src/game";
import { DialogRoot } from "../src/provider";
import { render } from "./helpers";

// A source that hands each listener the looks `tell` gives it, counting reads and listeners.
function source(first: ShClientLook) {
  let now = first;
  const listeners = new Set<(look: ShClientLook) => void>();
  const read = vi.fn(() => now);
  const look: ShClientLookSource = {
    read,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const tell = (next: ShClientLook) => {
    now = next;
    act(() => {
      for (const listener of listeners) listener(next);
    });
  };
  return { look, read, tell, listeners };
}

const FULL: ShClientLook = {
  accent: "rgb(26, 159, 255)",
  accentImage: "linear-gradient(red, blue)",
  text: "rgb(220, 222, 223)",
  mutedText: "rgb(184, 188, 191)",
  fontFamily: '"Motiva Sans", sans-serif',
  fontSize: "16px",
  surface: "rgb(35, 38, 46)",
  radius: "2px",
  button: {
    background: "rgba(255, 255, 255, 0.15)",
    text: "rgb(220, 222, 223)",
    focusBackground: "rgb(255, 255, 255)",
    focusText: "rgb(35, 38, 46)",
  },
  toggle: {
    track: "rgba(255, 255, 255, 0.15)",
    trackOn: "rgba(255, 255, 255, 0.15)",
    thumb: "rgb(255, 255, 255)",
    thumbOn: "rgb(250, 250, 250)",
    fill: "rgb(26, 159, 255)",
  },
  focus: {
    rowBackground: "rgb(56, 58, 65)",
    duration: "0.5s",
    text: "rgb(255, 255, 255)",
    mutedText: "rgb(220, 222, 223)",
    track: "rgb(35, 38, 46)",
    ring: "rgb(139, 146, 154)",
    thumbBorder: "2px solid rgb(103, 112, 123)",
  },
};

const FILLED: Record<string, string> = {
  "--sh-slider-fill": "linear-gradient(red, blue)",
  "--sh-new-badge-bg": "linear-gradient(red, blue)",
  "--sh-text": "rgb(220, 222, 223)",
  "--sh-text-dim": "rgb(184, 188, 191)",
  "--sh-font": '"Motiva Sans", sans-serif',
  "--sh-row-panel": "rgb(35, 38, 46)",
  "--sh-corner": "2px",
  "--sh-button-bg": "rgba(255, 255, 255, 0.15)",
  "--sh-button-text": "rgb(220, 222, 223)",
  "--sh-focus": "rgb(255, 255, 255)",
  "--sh-text-on-focus": "rgb(35, 38, 46)",
  "--sh-switch-off": "rgba(255, 255, 255, 0.15)",
  "--sh-switch-on": "rgb(26, 159, 255)",
  "--sh-switch-knob": "rgb(255, 255, 255)",
  "--sh-switch-knob-on": "rgb(250, 250, 250)",
  "--sh-card-focus": "rgb(56, 58, 65)",
  "--sh-focus-text": "rgb(255, 255, 255)",
  "--sh-focus-text-dim": "rgb(220, 222, 223)",
  "--sh-focus-track": "rgb(35, 38, 46)",
  "--sh-focus-ring": "rgb(139, 146, 154)",
  "--sh-focus-knob-border": "2px solid rgb(103, 112, 123)",
};

// The custom properties set on an element's own style.
function tokensOf(element: Element | null): Record<string, string> {
  const style = (element as HTMLElement | null)?.style;
  const tokens: Record<string, string> = {};
  for (const name of Array.from(style ?? [])) {
    if (name.startsWith("--")) tokens[name] = style?.getPropertyValue(name) ?? "";
  }
  return tokens;
}

const drawn = (ui: HostUiPort) => render(<ShProvider pluginId="test-plugin" ui={ui} />);

const rootIn = (container: Element) => container.querySelector("[data-sh-plugin]");

describe("The client's look on a root", () => {
  it("sets the tokens each value fills when the root is drawn", () => {
    const { look } = source(FULL);
    const { container } = drawn({ clientLook: look });
    expect(tokensOf(rootIn(container))).toEqual(FILLED);
  });

  it("follows each change, and drops a token whose value goes", () => {
    const { look, tell } = source(FULL);
    const { container } = drawn({ clientLook: look });
    tell({ accent: "rgb(255, 0, 0)", radius: "8px" });
    expect(tokensOf(rootIn(container))).toEqual({
      "--sh-slider-fill": "rgb(255, 0, 0)",
      "--sh-new-badge-bg": "rgb(255, 0, 0)",
      "--sh-corner": "8px",
    });
  });

  it("stops following when the root goes", () => {
    const { look, tell, listeners } = source(FULL);
    const { unmount } = drawn({ clientLook: look });
    expect(listeners.size).toBe(1);
    unmount();
    expect(listeners.size).toBe(0);
    expect(() => tell({ accent: "red" })).not.toThrow();
  });

  it("leaves a value that is missing, empty or no text to the stylesheet", () => {
    const odd = { accent: "", text: 3, toggle: { fill: "red" } } as unknown as ShClientLook;
    const { look } = source(odd);
    const { container } = drawn({ clientLook: look });
    expect(tokensOf(rootIn(container))).toEqual({ "--sh-switch-on": "red" });
  });

  it("takes a fill image over a fill color for the switch", () => {
    const { look } = source({ toggle: { fill: "red", fillImage: "linear-gradient(red, blue)" } });
    const { container } = drawn({ clientLook: look });
    expect(tokensOf(rootIn(container))).toEqual({
      "--sh-switch-on": "linear-gradient(red, blue)",
    });
  });

  it("fills the slider and the new badge with the highlight, its image over its color", () => {
    const { look } = source({ accent: "red", accentImage: "linear-gradient(red, blue)" });
    const { container } = drawn({ clientLook: look });
    expect(tokensOf(rootIn(container))).toEqual({
      "--sh-slider-fill": "linear-gradient(red, blue)",
      "--sh-new-badge-bg": "linear-gradient(red, blue)",
    });
  });

  it("leaves the accent of pieces the client does not have to the stylesheet", () => {
    const { look } = source(FULL);
    const { container } = drawn({ clientLook: look });
    expect(tokensOf(rootIn(container))).not.toHaveProperty("--sh-accent");
  });

  it("sets nothing without a source", () => {
    const { container } = drawn({});
    expect(tokensOf(rootIn(container))).toEqual({});
  });

  it("sets nothing from a source that throws", () => {
    const broken: ShClientLookSource = {
      read: () => {
        throw new Error("no document");
      },
      subscribe: () => {
        throw new Error("no document");
      },
    };
    const { container, unmount } = drawn({ clientLook: broken });
    expect(tokensOf(rootIn(container))).toEqual({});
    expect(unmount).not.toThrow();
  });

  it("keeps the root's own style over the look", () => {
    const { look } = source({ accent: "blue", text: "white" });
    const style = { "--sh-slider-fill": "green" } as CSSProperties;
    const { container } = render(
      <ShProvider pluginId="test-plugin" ui={{ clientLook: look }} style={style} />,
    );
    expect(tokensOf(rootIn(container))).toEqual({
      "--sh-slider-fill": "green",
      "--sh-new-badge-bg": "blue",
      "--sh-text": "white",
    });
  });

  it("reads once for the roots that share a source, and again for a root drawn after them", () => {
    const { look, read } = source(FULL);
    const ui = { clientLook: look };
    const first = render(
      <>
        <ShProvider pluginId="one" ui={ui} />
        <ShProvider pluginId="two" ui={ui} />
      </>,
    );
    expect(read).toHaveBeenCalledTimes(1);
    first.unmount();
    drawn(ui);
    expect(read).toHaveBeenCalledTimes(2);
  });

  // The new badge's corner on a root drawn over `look`.
  const cornerOver = (look: ShClientLookSource) =>
    tokensOf(rootIn(drawn({ clientLook: look }).container))["--sh-new-badge-corner"];

  it.each([
    ["no badge read", {}, undefined],
    ["a square badge", { newBadge: {} }, "0px"],
    ["one radius", { newBadge: { radius: "15px" } }, "15px"],
    ["four corners", { newBadge: { radius: "15px 15px 0px 0px" } }, "15px 15px 0px 0px"],
    ["an empty radius", { newBadge: { radius: "" } }, undefined],
    ["a radius that is no text", { newBadge: { radius: 15 } }, undefined],
  ])("sets the new badge's corner from %s", (_, look, corner) => {
    expect(cornerOver(source(look as ShClientLook).look)).toBe(corner);
  });

  it("keeps the new badge's last corner while no badge is read", () => {
    const { look, tell } = source({ radius: "2px", newBadge: { radius: "15px" } });
    const { container } = drawn({ clientLook: look });
    tell({ radius: "8px" });
    expect(tokensOf(rootIn(container))).toEqual({
      "--sh-corner": "8px",
      "--sh-new-badge-corner": "15px",
    });
    tell({ newBadge: {} });
    expect(tokensOf(rootIn(container))).toEqual({ "--sh-new-badge-corner": "0px" });
  });

  it("gives the last corner to a root drawn after the last one left, for that source only", () => {
    const { look, tell, read } = source({ newBadge: { radius: "15px" } });
    const first = drawn({ clientLook: look });
    tell({});
    first.unmount();
    expect(cornerOver(look)).toBe("15px");
    expect(read).toHaveBeenCalledTimes(2);
    expect(cornerOver(source({}).look)).toBeUndefined();
  });

  it("takes the corner a notice brings after a first look without one, with no other read", () => {
    const { look, tell, read } = source({});
    const { container } = render(
      <ShProvider pluginId="test-plugin" ui={{ clientLook: look }}>
        <ShNewBadge label="New" />
        <ShNewBadge label="New" />
      </ShProvider>,
    );
    expect(tokensOf(rootIn(container))).toEqual({});
    tell({ newBadge: { radius: "15px" } });
    expect(tokensOf(rootIn(container))).toEqual({ "--sh-new-badge-corner": "15px" });
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("keeps the root's own corner for the new badge over the look's", () => {
    const { look } = source({ newBadge: {} });
    const style = { "--sh-new-badge-corner": "4px" } as CSSProperties;
    const { container } = render(
      <ShProvider pluginId="test-plugin" ui={{ clientLook: look }} style={style} />,
    );
    expect(tokensOf(rootIn(container))).toEqual({ "--sh-new-badge-corner": "4px" });
  });

  it("sets the new badge's corner on a dialog's root, and follows it there", () => {
    const { look, tell } = source({ newBadge: { radius: "15px" } });
    const value = { pluginId: "test-plugin", ui: { clientLook: look }, input: "gamepad" as const };
    const { container } = render(
      <DialogRoot value={value}>
        <ShNewBadge label="New" />
      </DialogRoot>,
    );
    expect(tokensOf(rootIn(container))).toEqual({ "--sh-new-badge-corner": "15px" });
    tell({ newBadge: {} });
    expect(tokensOf(rootIn(container))).toEqual({ "--sh-new-badge-corner": "0px" });
  });

  it("sets the tokens on a dialog's root", () => {
    const { look, tell } = source({ accent: "blue" });
    const value = { pluginId: "test-plugin", ui: { clientLook: look }, input: "gamepad" as const };
    const { container } = render(<DialogRoot value={value} />);
    expect(tokensOf(rootIn(container))).toEqual({
      "--sh-slider-fill": "blue",
      "--sh-new-badge-bg": "blue",
    });
    tell({ accent: "red" });
    expect(tokensOf(rootIn(container))).toEqual({
      "--sh-slider-fill": "red",
      "--sh-new-badge-bg": "red",
    });
  });
});
