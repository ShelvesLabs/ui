import { act } from "react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import {
  ShButton,
  ShCollapsible,
  ShProvider,
  ShRow,
  ShSearchField,
  ShTextBox,
  ShTextField,
} from "../src";
import type { HostUiPort } from "../src";
import { ShSecretField } from "../src/inputs";
import { createMockFocusable, readCss, render, withProvider } from "./helpers";

const none = () => undefined;

// Every selector of the stylesheet that shows a focus, without the pointer's.
const SELECTORS = readCss("base.css")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .split("}")
  .map((rule) => rule.split("{")[0].trim())
  .filter((selector) => /\.sh-focus\b|:focus/.test(selector) && !/^@|data-sh-input/.test(selector))
  .map((selector) => selector.replace("::before", "").replace("::after", ""));

const lit = (root: Element) =>
  SELECTORS.filter((selector) => root.querySelector(selector) !== null).length;

const PIECES: Array<[name: string, piece: ReactNode, stop: string]> = [
  ["a row", <ShRow label="One" onActivate={none} />, ".sh-row"],
  ["a button", <ShButton onActivate={none}>Go</ShButton>, ".sh-btn"],
  [
    "a row around its button",
    <ShRow label="One" action={{ label: "Go", onActivate: none }} />,
    ".sh-btn",
  ],
  [
    "a folding section's header",
    <ShCollapsible title="More" open onToggle={none} />,
    ".sh-collapsible__header [tabindex], .sh-collapsible__header[tabindex]",
  ],
];

const text = { value: "", onChange: none, label: "Name" };
const TEXT_BOXES: typeof PIECES = [
  ["a text field", <ShTextField id="f" {...text} />, ".sh-input"],
  ["a search field", <ShSearchField {...text} />, ".sh-search"],
  ["a text box", <ShTextBox {...text} />, ".sh-textbox"],
  [
    "a secret field",
    <ShSecretField id="s" {...text} showLabel="Show" hideLabel="Hide" />,
    ".sh-secret",
  ],
];

function drawn(piece: ReactNode, ui?: HostUiPort) {
  return render(withProvider(piece, ui)).container;
}

const focus = (element: Element | null) => act(() => (element as HTMLElement).focus());

describe("the focus by what drew the stop", () => {
  const { MockFocusable } = createMockFocusable();
  // A target the browser can focus, as the client's elements are.
  const Target = (p: Record<string, unknown>) => <MockFocusable tabIndex={0} {...p} />;
  const host: HostUiPort = { focus: { FocusTarget: Target } };

  it.each(PIECES)("leaves %s at rest without the gamepad focus", (_name, piece, stop) => {
    const container = drawn(piece, host);
    const element = container.querySelector(stop) as HTMLElement;
    focus(element);
    expect(document.activeElement).toBe(element);
    expect(lit(container)).toBe(0);
    const target = element.closest("[data-sh-target]") as HTMLElement;
    for (const name of ["sh-focus", "gpfocus"]) {
      target.classList.add(name);
      expect(lit(container), name).toBeGreaterThan(0);
      target.classList.remove(name);
      expect(lit(container), name).toBe(0);
    }
  });

  it.each(TEXT_BOXES)("lights only %s while the caret is in it", (_name, piece, box) => {
    const container = drawn(
      <>
        {piece}
        <ShButton onActivate={none}>Go</ShButton>
      </>,
      host,
    );
    expect(lit(container)).toBe(0);
    focus(container.querySelector("input, textarea"));
    const now = SELECTORS.flatMap((selector) => Array.from(container.querySelectorAll(selector)));
    expect(now.length).toBeGreaterThan(0);
    for (const element of now) expect(element.closest(box)).not.toBeNull();
    focus(container.querySelector(".sh-btn"));
    expect(lit(container)).toBe(0);
  });

  it("shows either focus-within class on the piece around the focused stop", () => {
    const container = drawn(PIECES[2][1], host);
    const row = container.querySelector(".sh-row") as HTMLElement;
    expect(row.getAttribute("data-focus-within-class")).toBe("sh-focus-within");
    for (const name of ["sh-focus-within", "gpfocuswithin"]) {
      row.classList.add(name);
      expect(lit(container), name).toBeGreaterThan(0);
      row.classList.remove(name);
    }
  });

  it.each([...PIECES, ...TEXT_BOXES])(
    "lights %s by the element's focus in the fallback",
    (_name, piece, stop) => {
      const container = drawn(piece);
      expect(container.querySelector("[data-sh-target]")).toBeNull();
      expect(lit(container)).toBe(0);
      focus(
        container.querySelector(`${stop} :is(input, textarea)`) ?? container.querySelector(stop),
      );
      expect(lit(container)).toBeGreaterThan(0);
    },
  );

  it("lights a stop of a root without the target inside one that holds it", () => {
    const container = drawn(
      <ShProvider pluginId="inside" ui={{}}>
        {PIECES[0][1]}
      </ShProvider>,
      host,
    );
    focus(container.querySelector(".sh-row"));
    expect(lit(container)).toBeGreaterThan(0);
  });
});
