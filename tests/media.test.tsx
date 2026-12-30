import { act } from "react";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { ShArtBox, ShButtonMark, ShIcon, ShIconFrame, ShKey, ShKeyCombo } from "../src";
import type { ButtonCodesPort, ShMarkButton } from "../src";
import { BUTTON_MARKS } from "../src/kernel";
import { click, readCss, recordListeners, render, withProvider } from "./helpers";

const BUTTONS = Object.keys(BUTTON_MARKS) as ShMarkButton[];

describe("Media", () => {
  it("has a mark for every button the contract names, for Steam, the sticks and the back buttons", () => {
    type Printed = "L3" | "R3" | "L4" | "R4" | "L5" | "R5";
    expectTypeOf<keyof ButtonCodesPort | "STEAM" | Printed>().toEqualTypeOf<ShMarkButton>();
    expect(BUTTONS).toHaveLength(21);
  });

  it("draws each button by its own outline, its letters part of the drawing", () => {
    const { container } = render(
      withProvider(
        <>
          {BUTTONS.map((button) => (
            <ShButtonMark key={button} button={button} />
          ))}
        </>,
      ),
    );
    const marks = Array.from(container.querySelectorAll("svg.sh-mark"));
    expect(marks).toHaveLength(BUTTONS.length);
    const paths = marks.map((mark) => mark.querySelector("path")?.getAttribute("d"));
    expect(new Set(paths).size).toBe(BUTTONS.length);
    expect(container.querySelector("text")).toBeNull();
    expect(container.textContent).toBe("");
    const width = (button: ShMarkButton) =>
      marks[BUTTONS.indexOf(button)].getAttribute("viewBox")?.split(" ")[2];
    expect(["OK", "CANCEL", "SECONDARY", "OPTIONS"].map((b) => width(b as ShMarkButton))).toEqual([
      "24",
      "24",
      "24",
      "24",
    ]);
    expect(width("BUMPER_LEFT")).toBe("32");
    expect(width("STEAM")).toBe("44");
    expect(["L3", "R3", "L4", "R4", "L5", "R5"].map((b) => width(b as ShMarkButton))).toEqual(
      Array(6).fill("32"),
    );
  });

  it("names a mark by its label as an image, and hides one without a label", () => {
    const { container } = render(
      withProvider(
        <>
          <ShButtonMark button="OK" label="A button" />
          <ShButtonMark button="CANCEL" />
        </>,
      ),
    );
    const [named, hidden] = Array.from(container.querySelectorAll("svg"));
    expect(named.getAttribute("role")).toBe("img");
    expect(named.getAttribute("aria-label")).toBe("A button");
    expect(named.hasAttribute("aria-hidden")).toBe(false);
    expect(hidden.getAttribute("aria-hidden")).toBe("true");
    expect(hidden.hasAttribute("role")).toBe(false);
  });

  it("sizes marks and keys from the density tokens", () => {
    const tokens = readCss("tokens.css");
    expect(tokens).toMatch(/--sh-mark-h: 22px;[\s\S]*--sh-mark-h: 16px;/);
    expect(tokens).toMatch(/--sh-key-h: 24px;[\s\S]*--sh-key-h: 20px;/);
    expect(tokens).toMatch(/--sh-fs-key: 12px;[\s\S]*--sh-fs-key: 11px;/);
    const base = readCss("base.css");
    expect(base).toMatch(/\.sh-mark \{[^}]*height: var\(--sh-mark-h\);/);
    expect(base).toMatch(
      /\.sh-key \{[^}]*border: 2px solid #fff; border-bottom-color: rgba\(0, 0, 0, 0\.5\);/,
    );
  });

  it("draws a key with the caller's text", () => {
    const { container } = render(withProvider(<ShKey>Ctrl</ShKey>));
    const key = container.querySelector("kbd.sh-key");
    expect(key?.textContent).toBe("Ctrl");
  });

  it("names a combination as a whole, with a drawn plus between its parts", () => {
    const { container } = render(
      withProvider(
        <p>
          Press{" "}
          <ShKeyCombo
            label="Steam and A"
            keys={[{ button: "STEAM" }, { key: "Shift" }, { button: "OK" }]}
          />{" "}
          to open it
        </p>,
      ),
    );
    const combo = container.querySelector(".sh-key-combo") as HTMLElement;
    expect(combo.getAttribute("role")).toBe("img");
    expect(combo.getAttribute("aria-label")).toBe("Steam and A");
    expect(Array.from(combo.children, (c) => c.getAttribute("class"))).toEqual([
      "sh-mark",
      "sh-key-combo__plus",
      "sh-key",
      "sh-key-combo__plus",
      "sh-mark",
    ]);
    expect(combo.textContent).toBe("Shift");
    expect(container.querySelector("p")?.textContent).toBe("Press Shift to open it");
    const twice = render(
      withProvider(<ShKeyCombo keys={[{ button: "L4", twice: true }, { key: "F2" }]} />),
    ).container;
    expect(
      Array.from(twice.querySelector(".sh-key-combo")?.children ?? [], (c) =>
        c.getAttribute("class"),
      ),
    ).toEqual(["sh-mark", "sh-key-combo__twice", "sh-key-combo__plus", "sh-key"]);
    expect(twice.querySelector(".sh-key-combo__twice")?.textContent).toBe("×2");
    const hidden = render(withProvider(<ShKeyCombo keys={[{ key: "F5" }]} />)).container;
    expect(hidden.querySelector(".sh-key-combo")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("draws art at each ratio, the title over it until there is an image", () => {
    const { container } = render(
      withProvider(
        <>
          <ShArtBox title="Lantern" />
          <ShArtBox title="Lantern" ratio="square" src="lantern.png" />
          <ShArtBox title="Lantern" ratio="landscape" width={240} />
        </>,
      ),
    );
    const [portrait, square, landscape] = Array.from(container.querySelectorAll(".sh-art-box"));
    expect(portrait.getAttribute("data-sh-ratio")).toBe("portrait");
    expect(portrait.querySelector(".sh-art-box__title")?.textContent).toBe("Lantern");
    expect(portrait.querySelector("img")).toBeNull();
    expect(square.getAttribute("data-sh-ratio")).toBe("square");
    expect(square.querySelector(".sh-art-box__title")).toBeNull();
    expect(square.querySelector("img")?.getAttribute("alt")).toBe("");
    expect((landscape as HTMLElement).style.width).toBe("240px");
  });

  it("fades the image in once loaded, and shows the title when it fails", () => {
    const { container } = render(withProvider(<ShArtBox title="Lantern" src="lantern.png" />));
    const img = () => container.querySelector("img") as HTMLImageElement;
    expect(img().hasAttribute("data-sh-loaded")).toBe(false);
    act(() => {
      img().dispatchEvent(new Event("load"));
    });
    expect(img().getAttribute("data-sh-loaded")).toBe("true");
    const failing = render(withProvider(<ShArtBox title="Lantern" src="missing.png" />)).container;
    act(() => {
      failing.querySelector("img")?.dispatchEvent(new Event("error"));
    });
    expect(failing.querySelector("img")).toBeNull();
    expect(failing.querySelector(".sh-art-box__title")?.textContent).toBe("Lantern");
    expect(readCss("base.css")).toMatch(
      /\.sh-art-box__img \{[^}]*opacity: 0; transition: opacity var\(--sh-motion-fade\);/,
    );
  });

  it("is a focus stop only with an action, with its caption and badges", () => {
    const onActivate = vi.fn();
    const listeners = recordListeners();
    const { container } = render(
      withProvider(
        <>
          <ShArtBox title="Lantern" caption="Played 2 h" badges={<span>new</span>} />
          <ShArtBox title="Lantern" label="Open Lantern" onActivate={onActivate} />
        </>,
      ),
    );
    const [still, stop] = Array.from(container.querySelectorAll<HTMLElement>(".sh-art-box"));
    expect(still.tagName).toBe("DIV");
    expect(still.hasAttribute("tabindex")).toBe(false);
    expect(still.querySelector(".sh-art-box__caption")?.textContent).toBe("Played 2 h");
    expect(still.querySelector(".sh-art-box__badges")?.textContent).toBe("new");
    expect(stop.tagName).toBe("BUTTON");
    expect(stop.getAttribute("aria-label")).toBe("Open Lantern");
    click(stop);
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(listeners.added).toEqual([]);
    listeners.restore();
  });
});

describe("Icon frame", () => {
  it("frames a drawing of the plugin's as the built-in icons are", () => {
    const { container } = render(
      <>
        <ShIcon name="close" />
        <ShIconFrame className="mine">
          <path d="M3 10h18" />
        </ShIconFrame>
      </>,
    );
    const [icon, own] = Array.from(container.querySelectorAll("svg"));
    const attrs = (svg: Element) =>
      ["viewBox", "stroke", "stroke-width", "aria-hidden", "focusable"].map((name) =>
        svg.getAttribute(name),
      );
    expect(attrs(own)).toEqual(attrs(icon));
    expect(own.getAttribute("class")).toBe("sh-icon mine");
    expect(own.querySelector("path")?.getAttribute("d")).toBe("M3 10h18");
  });
});
