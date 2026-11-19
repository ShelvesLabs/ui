import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { cx, ensureStyles } from "../src";
import { baseCss, libraryCss, tokensCss } from "../src/css-text";
import type { ShBadgeKind, ShTagTone } from "../src";
import { readCss } from "./helpers";

const read = (name: string) => readCss(name).replace(/\/\*[\s\S]*?\*\//g, "");
const readFile = (file: string) => readFileSync(resolve(process.cwd(), file), "utf8");
const tokens = read("tokens.css");
// Keyframe blocks hold steps, not rules; a test of their own checks their names.
const KEYFRAMES = /@keyframes\s+([\w-]+)\s*\{(?:[^{}]*\{[^}]*\})*\s*\}/g;
const fullBase = read("base.css");
const base = fullBase.replace(KEYFRAMES, "");

const defined = (css: string, prefix: string) =>
  new Set(Array.from(css.matchAll(new RegExp(`(${prefix}[a-z0-9-]+)\\s*:`, "g")), (m) => m[1]));
const used = (css: string) =>
  new Set(Array.from(css.matchAll(/var\((--sh-[a-z0-9-]+)\)/g), (m) => m[1]));

// Component-local custom properties set inline or by a parent rule, always read with a fallback or set first.
const LOCAL = new Set([
  "--sh-fill",
  "--sh-art",
  "--sh-icon-bg",
  "--sh-indent",
  "--sh-tone",
  "--sh-switch-track",
]);

// Optional public tokens: read only with this fallback, documented in tokens.css, never declared
// there, so they follow a plugin's own override of the fallback token.
const OPTIONAL: Record<string, string> = {
  "--sh-switch-on": "--sh-accent",
};

const KINDS = [
  "native",
  "extension",
  "system",
  "verified",
  "community",
  "unverified",
  "factory",
] as const satisfies readonly ShBadgeKind[];
// Tones with a rule of their own; `neutral` is the default of the shared tag rule.
const TONES = ["accent", "info", "ok", "warning", "danger"] as const satisfies readonly ShTagTone[];

// Stop compiling when a type gains a member that the lists, and so the CSS checks, miss.
const COVERS_EVERY_KIND: Exclude<ShBadgeKind, (typeof KINDS)[number]> extends never ? true : false =
  true;
const COVERS_EVERY_TONE: Exclude<ShTagTone, (typeof TONES)[number] | "neutral"> extends never
  ? true
  : false = true;

const notices = readFile("THIRD_PARTY_NOTICES");
const ICON_FILES = ["src/icons/icons.tsx"];
// Keys of the PATHS object: `  back: <path …` or `  "eye-off": (`.
const iconNames = (file: string) =>
  Array.from(readFile(file).matchAll(/^ {2}"?([a-z0-9-]+)"?: [<(]/gm), (m) => m[1]);
// Rows of the origin tables: `  back        Tabler arrow-left …`. A row must name its source.
const tableRows = Array.from(
  notices.matchAll(/^ {2}([a-z0-9-]+) {2,}(?:Lucide|Tabler)/gm),
  (m) => m[1],
);

describe("Theming", () => {
  it("scopes every base rule under the zero-specificity plugin root", () => {
    const preludes = Array.from(base.matchAll(/([^{}]+)\{/g), (m) => m[1].trim()).filter(
      (p) => !p.startsWith("@"),
    );
    expect(preludes.length).toBeGreaterThan(50);
    for (const prelude of preludes) {
      for (const selector of prelude.split(/,(?![^(]*\))/)) {
        expect(selector.trim(), prelude).toMatch(/^:where\(\[data-sh-plugin/);
      }
    }
  });

  it("only reads tokens that the token stylesheet defines", () => {
    const shTokens = defined(tokens, "--sh-");
    for (const name of used(base)) {
      if (!LOCAL.has(name) && !(name in OPTIONAL)) expect(shTokens.has(name), name).toBe(true);
    }
  });

  it("covers the design token groups with the two row densities", () => {
    const shTokens = defined(tokens, "--sh-");
    for (const name of [
      "--sh-surface",
      "--sh-text-dim",
      "--sh-accent",
      "--sh-focus",
      "--sh-tag-info",
      "--sh-badge-extension",
      "--sh-radius-lg",
      "--sh-gap-lg",
      "--sh-row-h",
      "--sh-hit-min",
      "--sh-fs-xxl",
    ]) {
      expect(shTokens.has(name), name).toBe(true);
    }
    expect(tokens).toMatch(/--sh-row-h: 44px/);
    expect(tokens).toMatch(/--sh-row-h-page: 52px/);
    expect(base).toMatch(/\[data-sh-surface="page"\]\) \{ --sh-row-h: var\(--sh-row-h-page\); \}/);
  });

  it("declares the density sizes for native on the root and for compact on its attribute", () => {
    const preludes = Array.from(tokens.matchAll(/([^{}]+)\{/g), (m) => m[1].trim());
    expect(preludes).toEqual([
      ":where(:root)",
      ':where(:root, [data-sh-density="native"])',
      ':where([data-sh-density="compact"])',
    ]);
    const block = (prelude: string) => tokens.slice(tokens.indexOf(`${prelude} {`)).split("}")[0];
    const native = defined(block(':where(:root, [data-sh-density="native"])'), "--sh-");
    const compact = defined(block(':where([data-sh-density="compact"])'), "--sh-");
    expect([...compact].sort()).toEqual([...native].sort());
    for (const name of native) {
      expect(defined(block(":where(:root)"), "--sh-").has(name), name).toBe(false);
      expect(used(base).has(name), name).toBe(true);
    }
    // Native keeps the client's sizes; compact takes three quarters of the first mockups.
    const value = (css: string, name: string) =>
      new RegExp(`(?<![\\w-])${name}: ([^;]+);`).exec(css)?.[1];
    const pairs: Record<string, [string, string]> = {
      "--sh-row-h": ["44px", "36px"],
      "--sh-pad-y": ["10px", "6px"],
      "--sh-pad-x": ["16px", "13.5px"],
      "--sh-fs-md": ["16px", "12px"],
      "--sh-fs-sm": ["13px", "9.75px"],
      "--sh-btn-h": ["40px", "27px"],
      "--sh-tab-h": ["34px", "25.5px"],
      "--sh-knob": ["22px", "19.5px"],
      "--sh-switch-w": ["38px", "34.5px"],
      "--sh-section-h": ["48px", "36px"],
      "--sh-kv-h": ["36px", "27.75px"],
    };
    for (const [name, [nativeValue, compactValue]] of Object.entries(pairs)) {
      expect(value(block(':where(:root, [data-sh-density="native"])'), name), name).toBe(
        nativeValue,
      );
      expect(value(block(':where([data-sh-density="compact"])'), name), name).toBe(compactValue);
    }
    expect(tokens).not.toMatch(/--sh-hit-min: (?!44px)/);
  });

  it("keeps the header's icon buttons and pointer targets the same in both densities", () => {
    expect(base).toMatch(
      /:is\(\.sh-qam-header__top, \.sh-sidecar-tabs\) \.sh-btn \{\s*width: 27px; min-width: 27px; height: 27px;/,
    );
    expect(defined(tokens.split(":where(:root, ")[0], "--sh-").has("--sh-hit-min")).toBe(true);
  });

  it("reads the client's accent step, then its blue step, then Steam's blue", () => {
    expect(tokens).toMatch(/--sh-accent: var\(--color-accent-8, var\(--color-blue-8, #1a9fff\)\);/);
    expect(tokens).not.toMatch(/--gp/);
  });

  it("sets the page container, 960 px columns and pointer target size", () => {
    expect(base).toMatch(/container: sh-page \/ inline-size/);
    expect(base).toMatch(/@container sh-page \(min-width: 960px\)/);
    expect(base).toMatch(/\[data-sh-input="pointer"\][^{]*\{\s*min-height: var\(--sh-hit-min\)/);
    expect(base).toMatch(/@media \(hover: hover\)/);
  });

  it("reads optional tokens only with a fallback, never declares them", () => {
    const shTokens = defined(tokens, "--sh-");
    for (const [name, fallback] of Object.entries(OPTIONAL)) {
      expect(shTokens.has(name), name).toBe(false);
      expect(readCss("tokens.css"), name).toContain(name);
      const reads = Array.from(
        base.matchAll(new RegExp(`var\\(${name}\\b[^;]*`, "g")),
        (m) => m[0],
      );
      expect(reads.length, name).toBeGreaterThan(0);
      for (const reading of reads)
        expect(reading, name).toContain(`var(${name}, var(${fallback}))`);
    }
  });

  it("targets no particular plugin and defines only prefixed properties", () => {
    for (const css of [tokens, base]) {
      expect(css).not.toMatch(/data-sh-plugin\s*[~|^$*]?=/);
      for (const match of css.matchAll(/(?<![\w-])(--[a-zA-Z0-9-]+)\s*:/g)) {
        expect(match[1]).toMatch(/^--sh-/);
      }
    }
  });

  it("ships exactly the two stylesheets as the two stylesheet subpaths", () => {
    expect(readdirSync(resolve(process.cwd(), "css")).sort()).toEqual(["base.css", "tokens.css"]);
    const pkg = JSON.parse(readFile("package.json"));
    // Every export that reaches the stylesheet folder, wildcards included.
    const cssEntries = Object.entries(pkg.exports)
      .filter(([key, target]) => key.endsWith(".css") || JSON.stringify(target).includes("./css/"))
      .map(([key, target]) => `${key} ${String(target)}`);
    expect(cssEntries.sort()).toEqual([
      "./base.css ./css/base.css",
      "./tokens.css ./css/tokens.css",
    ]);
  });

  it.each(ICON_FILES)("records the origin of every icon in %s", (file) => {
    const names = iconNames(file);
    expect(names.length).toBeGreaterThan(10);
    for (const name of names) expect(tableRows, name).toContain(name);
  });

  it("lists only icons that exist, each once", () => {
    const known = new Set(ICON_FILES.flatMap(iconNames));
    for (const row of tableRows) expect(known.has(row), row).toBe(true);
    expect(new Set(tableRows).size).toBe(tableRows.length);
  });

  it("gives each badge kind its own tone token and rule, and no others", () => {
    const found = (css: string, pattern: RegExp) =>
      Array.from(css.matchAll(pattern), (m) => m[1]).sort();
    expect(COVERS_EVERY_KIND).toBe(true);
    expect(found(readCss("tokens.css"), /--sh-badge-([a-z-]+):/g)).toEqual([...KINDS].sort());
    expect(found(readCss("base.css"), /data-sh-kind="([a-z-]+)"/g)).toEqual([...KINDS].sort());
    for (const kind of KINDS) {
      expect(readCss("base.css"), kind).toContain(
        `.sh-badge[data-sh-kind="${kind}"] { --sh-tone: var(--sh-badge-${kind}); }`,
      );
    }
  });

  it("shows focus via the library class, Steam's class and focus-visible", () => {
    expect(base).toMatch(/\.sh-focusable[^{]*\):is\(\.sh-focus, \.gpfocus, :focus-visible\)/);
    expect(base).toMatch(/\.sh-focusable \{ outline: none;/);
  });

  it("marks states by shape", () => {
    expect(base).toMatch(/\.sh-dot\[data-sh-state="warning"\] \{[^}]*transform: rotate\(45deg\)/);
    expect(base).toMatch(/\.sh-dot\[data-sh-state="danger"\] \{[^}]*border-radius: 1px/);
    expect(base).toMatch(/\.sh-dot\[data-sh-state="off"\] \{[^}]*box-shadow: inset 0 0 0 2px/);
  });

  it("marks a selected tab or option in 15 % white and a selected list item by the accent", () => {
    expect(tokens).toMatch(/--sh-control-bg: rgba\(255, 255, 255, 0\.15\);/);
    const pill = "\\{ background: var\\(--sh-control-bg\\); color: var\\(--sh-text-strong\\); \\}";
    expect(base).toMatch(new RegExp(`\\.sh-segmented__opt\\[aria-checked="true"\\] ${pill}`));
    expect(base).toMatch(new RegExp(`\\.sh-pill-tab\\)\\[aria-selected="true"\\] ${pill}`));
    expect(base).not.toMatch(/inset 0 -2px/);
    for (const item of ['.sh-row[data-sh-selected="true"]', '.sh-nav-item[aria-selected="true"]']) {
      const rule = new RegExp(
        `${item.replace(/[.[\]]/g, "\\$&")} \\{[^}]*color: var\\(--sh-text-strong\\);[^}]*` +
          "color-mix\\(in srgb, var\\(--sh-accent\\) 22%, transparent\\), transparent\\)",
      );
      expect(base, item).toMatch(rule);
    }
  });

  it("shows focus as a band, a white fill or a gray ring, never a glow", () => {
    expect(base).toMatch(
      /\.sh-notification\):is\(\.sh-focus, \.gpfocus, :focus-visible, \.sh-focus-within, :focus-within\) \{[^}]*background-color: var\(--sh-focus-bg\)/,
    );
    expect(base).toMatch(
      /\.sh-choice:is\(\.sh-focus, \.gpfocus, :focus-visible\) \{[^}]*background: var\(--sh-focus\); color: var\(--sh-menu-text-on-focus\);/,
    );
    expect(base).toMatch(
      /\.sh-btn\[data-sh-variant="primary"\]:is\(\.sh-focus, \.gpfocus, :focus-visible\) \{ background: var\(--sh-accent\);/,
    );
    expect(base).toMatch(
      /\.sh-nav-item:is\(\.sh-focus, \.gpfocus, :focus-visible\) \{[^}]*border-inline-start-color: var\(--sh-accent\);[^}]*var\(--sh-accent\) 40%/,
    );
    expect(base).toMatch(
      /:is\(\.sh-btn, \.sh-circle-btn, \.sh-chip, \.sh-tab, \.sh-pill-tab, \.sh-segmented__opt\):is\(\.sh-focus, \.gpfocus, :focus-visible\) \{[^}]*background: var\(--sh-focus\); color: var\(--sh-text-on-focus\);/,
    );
    expect(base).toMatch(
      /\) \.sh-switch \{\s*--sh-switch-track: var\(--sh-focus-track\);\s*box-shadow: 0 0 0 4px var\(--sh-focus-ring\);/,
    );
    expect(base).toMatch(
      /\) \.sh-switch::after \{[^}]*width: calc\(var\(--sh-knob\) \+ 4px\);[^}]*border: 2px solid var\(--sh-focus-knob-edge\);/,
    );
    expect(base).toMatch(
      /\) \.sh-pill \{\s*background: var\(--sh-focus\); color: var\(--sh-text-on-focus\); box-shadow: var\(--sh-focus-lift\);/,
    );
    expect(base).toMatch(/\.sh-row:is\([^)]*\) \{ border-radius: var\(--sh-radius-xs\); \}/);
    expect(tokens).toMatch(/--sh-focus-track: #23262e;/);
    expect(tokens).toMatch(/--sh-focus-knob-edge: #67707b;/);
    expect(tokens).toMatch(/--sh-focus-lift: 0 4px 4px rgba\(0, 0, 0, 0\.25\);/);
    expect(tokens).toMatch(/--sh-focus-bg: rgba\(255, 255, 255, 0\.15\);/);
    expect(tokens).toMatch(/--sh-text-on-focus: #23262e;/);
    expect(`${tokens}${base}`).not.toMatch(/glow/);
  });

  it("marks a chosen card with the client's green check and focuses it by its panel", () => {
    expect(tokens).toMatch(/--sh-check: #59bf40;/);
    expect(tokens).toMatch(/--sh-card-focus: #383a41;/);
    expect(base).toMatch(
      /:is\(\.sh-item-card__check, \.sh-tile__check\) \{[^}]*color: var\(--sh-check\);/,
    );
    expect(base).toMatch(
      /\.sh-tile:is\(\.sh-focus, \.gpfocus, :focus-visible\) \{ background: var\(--sh-card-focus\); box-shadow: none; \}/,
    );
    expect(base).not.toMatch(
      /\[data-sh-selected="true"\] \{ box-shadow: inset 0 0 0 \dpx var\(--sh-accent\)/,
    );
  });

  it("sizes the slider's knob apart from the switch's, with the client's marks", () => {
    expect(tokens).toMatch(/--sh-knob: 22px;/);
    expect(tokens).toMatch(/--sh-slider-knob: 24px;/);
    expect(base).toMatch(
      /\.sh-slider__thumb \{[^}]*width: var\(--sh-slider-knob\); height: var\(--sh-slider-knob\);/,
    );
    expect(base).toMatch(
      /\.sh-slider__ends \{[^}]*line-height: var\(--sh-fs-xxs\); font-weight: 700; letter-spacing: 0\.5px;/,
    );
    expect(base).toMatch(
      /\.sh-section__title \{\s*font-size: var\(--sh-fs-md\); font-weight: 600; line-height: var\(--sh-lh-lg\); letter-spacing: 0\.5px;/,
    );
    expect(tokens).toMatch(/--sh-nav-pad-x: 24px;/);
    expect(base).toMatch(/\.sh-nav-item \{[^}]*padding: var\(--sh-pad-y\) var\(--sh-nav-pad-x\);/);
  });

  it("draws text in the client's gray at rest and titles in white", () => {
    expect(tokens).toMatch(/--sh-text: #dcdedf;/);
    expect(tokens).toMatch(/--sh-text-strong: #fff;/);
    for (const title of [".sh-qam-header__title", ".sh-page__title", ".sh-modal__title"]) {
      expect(base, title).toMatch(
        new RegExp(`\\${title} \\{[^}]*color: var\\(--sh-text-strong\\)`),
      );
    }
    expect(base).toMatch(
      /\.sh-section__title \{[^}]*text-transform: uppercase; color: var\(--sh-text-faint\);/,
    );
  });

  it("draws what the client lacks as the hub's mockups do", () => {
    expect(base).toMatch(
      /\.sh-collapsible__title \{\s*font-size: var\(--sh-fs-sm\); font-weight: 700; letter-spacing: 0\.08em; text-transform: uppercase;/,
    );
    expect(base).toMatch(
      /:is\(\.sh-qam-header__top, \.sh-sidecar-tabs\) \.sh-btn \{\s*width: 27px; min-width: 27px; height: 27px;/,
    );
    expect(base).toMatch(
      /:is\(\.sh-collapsible, \.sh-sidecar\) \.sh-row::after \{ content: none; \}/,
    );
    for (const part of [".sh-chip", ".sh-circle-btn"]) {
      expect(base, part).toMatch(
        new RegExp(`\\${part} \\{[^}]*background: var\\(--sh-surface-hi\\);`),
      );
    }
    expect(base).toMatch(/\.sh-item-card \{[^}]*border-radius: var\(--sh-radius-md\);/);
  });

  it("leaves a Quick Access panel transparent and paints pages in the client's color", () => {
    expect(tokens).toMatch(/--sh-panel-bg: transparent;/);
    expect(base).toMatch(/\[data-sh-surface="qam"\]\) \{ background: var\(--sh-panel-bg\); \}/);
    expect(tokens).toMatch(/--sh-page-bg: #0e141b;/);
    expect(base).toMatch(/\.sh-page \{[^}]*background: var\(--sh-page-bg\);/);
  });

  it("separates panel rows by an inset hairline and insets buttons in a section", () => {
    expect(base).toMatch(
      /\[data-sh-surface="qam"\]\) \.sh-row::after \{[^}]*bottom: 0; left: var\(--sh-pad-x\); right: var\(--sh-pad-x\); height: 1px;/,
    );
    expect(base).toMatch(/\.sh-section > \.sh-btn \{ margin: 10px var\(--sh-pad-x\); \}/);
    expect(tokens).toMatch(/--sh-pad-x: 16px;/);
  });

  it("leaves room at a page's end and scrolls focus clear of its edges", () => {
    expect(base).toMatch(/\.sh-page__body \{[^}]*padding: 8px 36px 72px;/);
    expect(base).toMatch(/\.sh-page__body :where\(\*\) \{ scroll-margin-block: 24px 64px; \}/);
  });

  it("maps exactly the meaning tones to tokens of their meaning", () => {
    expect(COVERS_EVERY_TONE).toBe(true);
    const rules = Array.from(
      base.matchAll(
        /\.sh-tag\[data-sh-tone="([a-z-]+)"\] \{ --sh-tone: var\((--sh-[a-z-]+)\); \}/g,
      ),
      (m) => [m[1], m[2]],
    );
    expect(rules.map(([tone]) => tone).sort()).toEqual([...TONES].sort());
    expect(Object.fromEntries(rules)).toEqual({
      accent: "--sh-accent",
      info: "--sh-tag-info",
      ok: "--sh-ok",
      warning: "--sh-warning",
      danger: "--sh-danger",
    });
    // One word per meaning: the shorter and older spellings are gone from both stylesheets.
    for (const css of [tokens, base]) {
      expect(css).not.toMatch(/data-sh-(?:tone|state|level)="(?:warn|bad|information)"/);
      expect(css).not.toMatch(/--sh-(?:log-)?warn\b(?!ing)|--sh-tag-information/);
    }
    expect(base).toMatch(/:is\(\.sh-tag, \.sh-badge\) \{\s*--sh-tone: var\(--sh-tag-neutral\);/);
    expect(Array.from(tokens.matchAll(/--sh-tag-([a-z-]+):/g), (m) => m[1]).sort()).toEqual([
      "info",
      "neutral",
    ]);
  });

  it("inserts a text once per id; another text gets its own element", () => {
    const doc = document.implementation.createHTMLDocument("qam");
    const first = ensureStyles(doc, ".x{}", "game-notes");
    const second = ensureStyles(doc, ".x{}", "game-notes");
    const third = ensureStyles(doc, ".y{}", "game-notes");
    const styles = Array.from(doc.querySelectorAll("style[data-sh-styles='game-notes']"));
    expect(second).toBe(first);
    expect(styles).toEqual([first, third]);
    expect(first.textContent).toBe(".x{}");
    expect(third.textContent).toBe(".y{}");
  });

  it("prefixes every keyframe name, and stops motion under reduced motion", () => {
    const names = Array.from(fullBase.matchAll(KEYFRAMES), (m) => m[1]);
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name).toMatch(/^sh-/);
    const reduced =
      /@media \(prefers-reduced-motion: reduce\) \{([^@]*)\}/.exec(fullBase)?.[1] ?? "";
    expect(reduced).toMatch(/transition: none !important; animation: none !important/);
    expect(reduced).not.toMatch(/display: none|visibility: hidden|opacity: 0/);
  });

  it("lets the pointer through an overlay card", () => {
    expect(base).toMatch(/\.sh-overlay-card \{[^}]*pointer-events: none/);
  });

  it("exposes each stylesheet's text as its file, and both with the tokens first", () => {
    expect(tokensCss).toBe(readCss("tokens.css"));
    expect(baseCss).toBe(readCss("base.css"));
    expect(libraryCss).toBe(`${tokensCss}\n${baseCss}`);
  });

  it("joins the truthy class names with single spaces", () => {
    expect(cx("a", false, null, undefined, "", "b")).toBe("a b");
    expect(cx()).toBe("");
  });

  it("keeps selectors past the scope id-free and at most three classes", () => {
    const selectors = Array.from(base.matchAll(/([^{}]+)\{/g), (m) => m[1].trim())
      .filter((p) => !p.startsWith("@"))
      .flatMap((p) => splitTopLevel(p));
    expect(selectors.length).toBeGreaterThan(50);
    for (const selector of selectors) {
      const [ids, classes] = specificity(selector);
      expect(ids, selector).toBe(0);
      expect(classes, selector).toBeLessThanOrEqual(3);
    }
    const motion = /:where\(\*\) \{ transition: none !important; animation: none !important; \}/;
    expect(base.replace(motion, "")).not.toContain("!important");
  });
});

function splitTopLevel(list: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    const ch = list[i];
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if (ch === "," && depth === 0) {
      out.push(list.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(list.slice(start).trim());
  return out;
}

// The text inside the parentheses that open at `open`, and the index after the closing one.
function group(text: string, open: number): [string, number] {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === "(") depth++;
    else if (text[i] === ")" && --depth === 0) return [text.slice(open + 1, i), i + 1];
  }
  return [text.slice(open + 1), text.length];
}

type Specificity = [ids: number, classes: number, types: number];
const larger = (a: Specificity, b: Specificity) =>
  a[0] !== b[0] ? a[0] > b[0] : a[1] !== b[1] ? a[1] > b[1] : a[2] > b[2];

// Specificity of one selector: :where() counts zero, :is(), :not() and :has() their most
// specific argument, pseudo-elements and element names count as types.
function specificity(selector: string): Specificity {
  const total: Specificity = [0, 0, 0];
  let i = 0;
  while (i < selector.length) {
    const rest = selector.slice(i);
    const fn = /^:(where|is|not|has)\(/.exec(rest);
    if (fn) {
      const [inner, end] = group(selector, i + fn[0].length - 1);
      if (fn[1] !== "where") {
        const max = splitTopLevel(inner)
          .map(specificity)
          .reduce((a, b) => (larger(b, a) ? b : a), [0, 0, 0] as Specificity);
        for (const k of [0, 1, 2] as const) total[k] += max[k];
      }
      i = end;
      continue;
    }
    const token = /^(::?-?[a-z-]+|[.#][a-z0-9_-]+|\[[^\]]*\]|[a-z][a-z0-9-]*|\*|[\s>+~]+)/i.exec(
      rest,
    );
    if (!token) throw new Error(`cannot read "${rest}" in ${selector}`);
    const t = token[0];
    if (t.startsWith("#")) total[0]++;
    else if (t.startsWith(".") || t.startsWith("[") || (t.startsWith(":") && !t.startsWith("::")))
      total[1]++;
    else if (t.startsWith("::") || /^[a-z]/i.test(t)) total[2]++;
    i += t.length;
  }
  return total;
}
