import { describe, expect, it } from "vitest";
import { readCss } from "./helpers";

const plain = (name: string) => readCss(name).replace(/\/\*[\s\S]*?\*\//g, "");
const base = plain("base.css");

// Each rule's selector, without the root's scope, and its declarations.
const rules = Array.from(base.matchAll(/([^{}]+)\{([^{}]*)\}/g), ([, selector, body]) => ({
  selector: selector.trim().split(":where([data-sh-plugin]) ").join(""),
  body,
}));
const reading = (text: string) => rules.filter((rule) => rule.body.includes(text));
const selectors = (text: string) => reading(text).map((rule) => rule.selector);

const TOKENS = [
  "--sh-ground",
  "--sh-ground-mid",
  "--sh-ground-end",
  "--sh-ground-glow",
  "--sh-ground-glow-top",
  "--sh-ground-text",
  "--sh-title-color",
];

describe("The ground and the titles' color", () => {
  it("are set by nobody but the plugin, and documented", () => {
    for (const name of TOKENS) {
      expect(plain("tokens.css") + base, name).not.toMatch(new RegExp(`${name}:`));
      expect(readCss("tokens.css"), name).toContain(name);
    }
  });

  it("paint each surface over its own background, which stays without them", () => {
    const painted = reading("var(--sh-ground-paint,");
    expect(painted.map((rule) => rule.selector).sort()).toEqual([
      ".sh-confirm",
      ".sh-modal",
      '.sh-modal[data-sh-size="expanded"]',
      ".sh-page",
      ".sh-page__main",
      ".sh-sidecar",
      ":where([data-sh-plugin].sh-ground), .sh-ground",
      ':where([data-sh-plugin][data-sh-surface="qam"])',
    ]);
    // Only the paint itself reads the sides with no value to fall back to: it is none without them.
    const bare = selectors("var(--sh-ground-sides)");
    expect(bare).toHaveLength(1);
    expect(bare[0]).toContain(".sh-page__main");
  });

  it("keep opaque what stays at the top while the rest scrolls, with a soft edge", () => {
    const opaque = selectors("background: var(--sh-ground-sides, var(--sh-look-page-bg");
    expect(opaque).toEqual([".sh-page__strip", ".sh-page__top"]);
    const [edge] = reading("mask-image: linear-gradient(#000, transparent)");
    expect(edge.selector).toMatch(
      /\.sh-page__top, \.sh-page__strip, .*\.sh-modal__title\)::after$/,
    );
    expect(edge.body).toContain("background: var(--sh-ground-sides, none);");
    expect(edge.body).toContain("pointer-events: none;");
  });

  it("color every title and no other text", () => {
    const titles = selectors("var(--sh-title-color");
    expect(titles.length).toBeGreaterThan(10);
    for (const selector of titles) expect(selector).toMatch(/(title|__heading)$/);
    for (const title of [
      ".sh-page__title",
      ".sh-qam-header__title",
      ".sh-modal__title",
      ".sh-confirm__title",
      ".sh-section__title",
      ".sh-collapsible__title",
    ])
      expect(titles).toContain(title);
  });

  it("reach no focus, control or row", () => {
    const states = /focus|:hover|aria-|\.sh-(row|btn|switch|slider|seg|tab|pill|progress|nav-item)/;
    for (const { selector, body } of rules)
      if (/--sh-(ground|title-color)/.test(body)) expect(selector).not.toMatch(states);
  });
});
