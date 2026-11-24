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
  "--sh-at",
  "--sh-cut",
  "--sh-group-color",
  "--sh-icon-bg",
  "--sh-indent",
  "--sh-share",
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

const value = (css: string, name: string) =>
  new RegExp(`(?<![\\w-])${name}: ([^;]+);`).exec(css)?.[1];
const block = (prelude: string) => tokens.slice(tokens.indexOf(`${prelude} {`)).split("}")[0];
const NATIVE = ':where(:root, [data-sh-density="native"])';
const COMPACT = ':where([data-sh-density="compact"])';

// The density table: the client's sizes, and compact on the client's root scale.
const DENSITY_TABLE: Record<string, [native: string, compact: string]> = {
  "--sh-fs-xxs": ["10px", "10px"],
  "--sh-fs-xs": ["11px", "11px"],
  "--sh-fs-desc": ["12px", "11px"],
  "--sh-lh-desc": ["16px", "14px"],
  "--sh-fs-sm": ["13px", "11px"],
  "--sh-fs-segment": ["14px", "11px"],
  "--sh-fs-md": ["16px", "13px"],
  "--sh-lh-md": ["20px", "17px"],
  "--sh-fs-lg": ["17px", "15px"],
  "--sh-fs-heading": ["18px", "15px"],
  "--sh-lh-lg": ["22px", "20px"],
  "--sh-fs-xl": ["22px", "18px"],
  "--sh-lh-xl": ["28px", "23px"],
  "--sh-fs-xxl": ["30px", "22px"],
  "--sh-gap-sm": ["6px", "4px"],
  "--sh-gap-md": ["10px", "8px"],
  "--sh-gap-lg": ["16px", "12px"],
  "--sh-pad-x": ["16px", "12px"],
  "--sh-pad-y": ["10px", "8px"],
  "--sh-row-gap-page": ["6px", "4px"],
  "--sh-row-pad-page": ["12px", "8px"],
  "--sh-nav-pad-x": ["24px", "16px"],
  "--sh-indent-step": ["20px", "16px"],
  "--sh-sidecar-pad-x": ["18px", "12px"],
  "--sh-btn-pad-x": ["24px", "12px"],
  "--sh-pill-pad-x": ["16px", "12px"],
  "--sh-btn-h": ["40px", "36px"],
  "--sh-row-h": ["44px", "36px"],
  "--sh-row-h-page": ["64px", "48px"],
  "--sh-segment-h": ["32px", "24px"],
  "--sh-tab-h": ["34px", "24px"],
  "--sh-action-min-w": ["160px", "120px"],
  "--sh-switch-w": ["38px", "34px"],
  "--sh-knob": ["22px", "20px"],
  "--sh-slider-track": ["6px", "4px"],
  "--sh-slider-knob": ["24px", "18px"],
  "--sh-icon": ["20px", "16px"],
  "--sh-icon-sm": ["16px", "12px"],
  "--sh-chip-h": ["30px", "24px"],
  "--sh-label-h": ["20px", "16px"],
  "--sh-section-h": ["48px", "36px"],
  "--sh-kv-h": ["36px", "28px"],
  "--sh-log-h": ["38px", "28px"],
  "--sh-card-h": ["64px", "48px"],
  "--sh-sidecar-bar-h": ["68px", "48px"],
  "--sh-plugin-icon": ["30px", "24px"],
  "--sh-circle-sm": ["36px", "30px"],
  "--sh-circle-lg": ["56px", "44px"],
};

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
    expect(tokens).toMatch(/--sh-row-h-page: 64px/);
    expect(base).toMatch(/\[data-sh-surface="page"\]\) \{ --sh-row-h: var\(--sh-row-h-page\); \}/);
  });

  it("declares the density sizes for native on the root and for compact on its attribute", () => {
    const preludes = Array.from(tokens.matchAll(/([^{}]+)\{/g), (m) => m[1].trim());
    expect(preludes).toEqual([":where(:root)", NATIVE, COMPACT]);
    const native = defined(block(NATIVE), "--sh-");
    const compact = defined(block(COMPACT), "--sh-");
    expect([...compact].sort()).toEqual([...native].sort());
    for (const name of native) {
      expect(defined(block(":where(:root)"), "--sh-").has(name), name).toBe(false);
      expect(used(base).has(name), name).toBe(true);
    }
    for (const [name, [nativeValue, compactValue]] of Object.entries(DENSITY_TABLE)) {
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
      /:is\(\.sh-btn, \.sh-circle-btn, \.sh-chip, \.sh-tab, \.sh-pill-tab, \.sh-segmented__opt, \.sh-launch\):is\(\.sh-focus, \.gpfocus, :focus-visible\) \{[^}]*background: var\(--sh-focus\); color: var\(--sh-text-on-focus\);/,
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

  it("marks a chosen card or tile in 15 % white with the green check", () => {
    expect(tokens).toMatch(/--sh-check: #59bf40;/);
    expect(tokens).toMatch(/--sh-card-focus: #383a41;/);
    expect(base).toMatch(
      /:is\(\.sh-item-card__check, \.sh-tile__check\) \{[^}]*color: var\(--sh-check\);/,
    );
    expect(base).toMatch(
      /\.sh-tile\[data-sh-selected="true"\] \{ background: var\(--sh-control-bg\); \}/,
    );
    expect(base).toMatch(
      /\.sh-item-card\[data-sh-selected="true"\] \{ background-color: var\(--sh-control-bg\); \}/,
    );
    expect(base).not.toMatch(
      /\[data-sh-selected="true"\] \{ box-shadow: inset 0 0 0 \dpx var\(--sh-accent\)/,
    );
  });

  it("focuses an item card by the lighter panel and a tile by a white ring", () => {
    expect(base).toMatch(
      /\.sh-item-card:is\([^)]*\) \{ background-color: var\(--sh-card-focus\); \}/,
    );
    expect(base).toMatch(
      /:is\(\.sh-focusable, \.sh-capsule, \.sh-tile\):is\(\.sh-focus, \.gpfocus, :focus-visible\) \{\s*outline: none;\s*box-shadow: 0 0 0 2px var\(--sh-focus\);/,
    );
    expect(base).not.toMatch(/\.sh-tile:is\([^)]*\) \{[^}]*--sh-card-focus/);
    expect(base).toMatch(
      /\.sh-art-box:is\(\.sh-focus, \.gpfocus, :focus-visible\) \.sh-art-box__frame \{ box-shadow: 0 0 0 2px var\(--sh-focus\); \}/,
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
    expect(tokens).toMatch(/--sh-page-gradient: radial-gradient\(at 0 0, #060a0e, #0e141b\);/);
    expect(base).toMatch(
      /\.sh-page \{[^}]*background-color: var\(--sh-page-bg\); background-image: var\(--sh-page-gradient\);/,
    );
  });

  it("separates panel rows by an inset hairline and insets buttons in a section", () => {
    expect(base).toMatch(
      /\[data-sh-surface="qam"\]\) \.sh-row::after \{[^}]*bottom: 0; left: var\(--sh-pad-x\); right: var\(--sh-pad-x\); height: 1px;/,
    );
    expect(base).toMatch(
      /\.sh-section > :is\(\.sh-btn, \.sh-btn-set\) \{ margin: 10px var\(--sh-pad-x\); \}/,
    );
    expect(tokens).toMatch(/--sh-pad-x: 16px;/);
  });

  it("leaves 40 px at a page's top and end and scrolls focus clear of both", () => {
    expect(base).toMatch(/\.sh-page__header \{[^}]*padding: 40px 24px 8px;/);
    expect(base).toMatch(/\.sh-page__body \{[^}]*padding: 8px 36px 40px;/);
    expect(base).toMatch(/\.sh-page__body :where\(\*\) \{ scroll-margin-block: 48px 48px; \}/);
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

// The rule text of the first rule whose selector ends with `selector`.
function rule(selector: string): string {
  const at = base.indexOf(`${selector} {`);
  if (at < 0) throw new Error(`no rule for ${selector}`);
  return base.slice(at, base.indexOf("}", at));
}

describe("Theming: the client's measures", () => {
  it("draws a panel row's line in three weights, and none on page rows", () => {
    const qam = ':where([data-sh-plugin][data-sh-surface="qam"])';
    expect(rule(`${qam} .sh-row[data-sh-line="thick"]::after`)).toMatch(/height: 1\.5px;/);
    expect(rule(`${qam} .sh-row[data-sh-line="none"]::after`)).toMatch(/content: none;/);
    expect(base).not.toMatch(/\[data-sh-surface="page"\]\) \.sh-row::after/);
    expect(rule(":where([data-sh-plugin]) .sh-hairline")).toMatch(
      /height: 1px;[^}]*background: var\(--sh-border-strong\);/,
    );
    expect(rule(':where([data-sh-plugin]) .sh-hairline[data-sh-weight="thick"]')).toMatch(
      /height: 1\.5px;/,
    );
  });

  it("makes each page row a panel 6 px from the next, lighter with focus", () => {
    const page = rule(':where([data-sh-plugin][data-sh-surface="page"]) .sh-row');
    expect(page).toMatch(/margin-block-end: var\(--sh-row-gap-page\);/);
    expect(page).toMatch(/padding: var\(--sh-row-pad-page\);/);
    expect(page).toMatch(
      /border-radius: var\(--sh-radius-xs\); background-color: var\(--sh-row-panel\);/,
    );
    expect(tokens).toMatch(/--sh-row-panel: #23262e;/);
    expect(base).toMatch(
      /\[data-sh-surface="page"\]\) \.sh-row:is\([^)]*\) \{ background-color: var\(--sh-card-focus\); \}/,
    );
    expect(base).not.toMatch(/\[data-sh-surface="page"\]\) \.sh-row__label/);
    expect(rule(":where([data-sh-plugin]) .sh-row__label")).toMatch(
      /line-height: var\(--sh-lh-md\);/,
    );
  });

  it("sets descriptions at 12/16 in the dimmer gray, 4 px under the label", () => {
    expect(rule(":where([data-sh-plugin]) .sh-row__desc")).toMatch(
      /font-size: var\(--sh-fs-desc\); line-height: var\(--sh-lh-desc\); color: var\(--sh-text-dim\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-row__text")).toMatch(/gap: var\(--sh-gap-xs\);/);
    expect(rule(":where([data-sh-plugin]) .sh-section__note")).toMatch(
      /font-size: var\(--sh-fs-desc\); line-height: var\(--sh-lh-desc\); color: var\(--sh-text-dim\);/,
    );
  });

  it("grays disabled text and draws links in the accent", () => {
    expect(tokens).toMatch(/--sh-text-disabled: #67707b;/);
    expect(
      rule(':where([data-sh-plugin]) :is(.sh-row, .sh-row__main)[aria-disabled="true"]'),
    ).toMatch(/opacity: 1; color: var\(--sh-text-disabled\);/);
    expect(tokens).toMatch(/--sh-link: var\(--sh-accent\);/);
    expect(rule(":where([data-sh-plugin]) :where(a)")).toMatch(/color: var\(--sh-link\);/);
  });

  it("draws a page section's subtitle at 16/36, weight 500, in the light gray", () => {
    expect(
      rule(':where([data-sh-plugin]) .sh-section[data-sh-variant="page"] .sh-section__title'),
    ).toMatch(
      /font-weight: 500; line-height: 36px; letter-spacing: 0; text-transform: none; color: var\(--sh-text\);/,
    );
  });

  it("draws the client's text field: 10 % white, square, white with black text when focused", () => {
    expect(tokens).toMatch(/--sh-field-bg: rgba\(255, 255, 255, 0\.1\);/);
    expect(rule(":where([data-sh-plugin]) .sh-input")).toMatch(
      /border-radius: 0; background: var\(--sh-field-bg\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-input__field")).toMatch(
      /color: var\(--sh-text-faint\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-input__field::placeholder")).toMatch(
      /font-style: italic; color: var\(--sh-text-disabled\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-input:is(.sh-focus-within, :focus-within)")).toMatch(
      /background: var\(--sh-focus\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-search:is(.sh-focus-within, :focus-within)")).toMatch(
      /background: var\(--sh-focus\);/,
    );
    expect(base).not.toMatch(/:is\(\.sh-focus-within, :focus-within\) \{ box-shadow: 0 0 0 2px/);
  });

  it("puts the dropdown box at 250 px on a page, 200 on a narrow one, faded when disabled", () => {
    expect(
      rule(':where([data-sh-plugin][data-sh-surface="page"]) .sh-row__control:has(> .sh-pill)'),
    ).toMatch(/flex: 0 1 250px;/);
    expect(base).toMatch(
      /@container sh-page \(max-width: 599px\) \{\s*:where\(\[data-sh-plugin\]\[data-sh-surface="page"\]\) \.sh-row__control:has\(> \.sh-pill\) \{ flex-basis: 200px; \}/,
    );
    expect(rule(':where([data-sh-plugin]) [aria-disabled="true"] .sh-pill')).toMatch(
      /opacity: 0\.4; background: var\(--sh-disabled-bg\);/,
    );
    expect(tokens).toMatch(/--sh-disabled-bg: #131418;/);
  });

  it("swaps the dropdown box for the client's 36 px choice box in compact", () => {
    expect(rule(":where([data-sh-plugin]) .sh-pill")).toMatch(
      /background: var\(--sh-box-bg\); color: var\(--sh-box-text\);/,
    );
    expect(value(block(NATIVE), "--sh-box-bg")).toBe("var(--sh-control-bg)");
    expect(value(block(COMPACT), "--sh-box-bg")).toBe("#3d4450");
    expect(value(block(COMPACT), "--sh-box-text")).toBe("#fff");
    expect(value(block(COMPACT), "--sh-btn-h")).toBe("36px");
  });

  it("draws the client's disabled switch, its motion and the pointer's halo", () => {
    expect(rule(':where([data-sh-plugin]) [aria-disabled="true"] .sh-switch')).toMatch(
      /background: var\(--sh-text-disabled\);/,
    );
    expect(rule(':where([data-sh-plugin]) [aria-disabled="true"] .sh-switch::after')).toMatch(
      /background: var\(--sh-text-faint\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-switch")).toMatch(
      /transition: background var\(--sh-motion-control\), box-shadow var\(--sh-motion-control\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-switch::after")).toMatch(
      /box-shadow: var\(--sh-knob-shadow\); transition: transform var\(--sh-motion-knob\);/,
    );
    expect(base).toMatch(
      /\[data-sh-input="pointer"\]\) \.sh-row:hover \.sh-switch \{ box-shadow: 0 0 0 4px rgba\(255, 255, 255, 0\.3\); \}/,
    );
  });

  it("rings a focused slider knob, leaves room for an icon and narrows a track with marks", () => {
    expect(base).toMatch(
      /\.sh-row__main:is\(\.sh-focus, \.gpfocus, :focus-visible\) \.sh-slider__thumb \{ box-shadow: 0 0 0 3px var\(--sh-focus-bg\), var\(--sh-knob-shadow\); \}/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-slider__icon")).toMatch(
      /margin-inline-end: var\(--sh-gap-md\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-slider__track")).toMatch(
      /height: var\(--sh-slider-track\);/,
    );
    expect(
      rule(
        ':where([data-sh-plugin]) .sh-slider-row[data-sh-marks="true"] :is(.sh-slider__track, .sh-slider__marks)',
      ),
    ).toMatch(/margin-inline: 10px;/);
    expect(rule(":where([data-sh-plugin]) .sh-slider__marks")).toMatch(
      /line-height: var\(--sh-fs-xxs\); font-weight: 700; letter-spacing: 0\.5px;/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-slider__mark:first-child")).toMatch(/left: 0;/);
    expect(rule(":where([data-sh-plugin]) .sh-slider__mark:last-child")).toMatch(/right: 0;/);
  });

  it("draws the client's segmented group, and a strip of pills in a section's header", () => {
    const option = rule(":where([data-sh-plugin]) .sh-segmented__opt");
    expect(option).toMatch(/flex: 1 1 0;/);
    expect(option).toMatch(
      /min-height: var\(--sh-segment-h\);[^}]*border-radius: var\(--sh-radius-xs\);/,
    );
    expect(option).toMatch(
      /background: var\(--sh-segment-bg\); color: var\(--sh-text-dim\); font-size: var\(--sh-fs-segment\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-segmented")).toMatch(/gap: var\(--sh-gap-sm\);/);
    expect(tokens).toMatch(/--sh-segment-bg: #2a2e36;/);
    expect(rule(':where([data-sh-plugin]) .sh-segmented__opt[aria-checked="true"]')).toMatch(
      /background: radial-gradient\(color-mix\(in srgb, var\(--sh-accent\) 73%, transparent\), var\(--sh-accent\)\);/,
    );
    const strip = ":where([data-sh-plugin]) :is(.sh-section__header, .sh-collapsible__header)";
    expect(rule(`${strip} .sh-segmented__opt`)).toMatch(/border-radius: var\(--sh-radius-pill\);/);
    expect(rule(`${strip} .sh-segmented__opt[aria-checked="true"]`)).toMatch(
      /background: var\(--sh-control-bg\);/,
    );
  });

  it("pads a tab with its count 8 px each side, the count gray inside it", () => {
    expect(rule(":where([data-sh-plugin]) :is(.sh-tab, .sh-pill-tab):has(.sh-count)")).toMatch(
      /padding-inline: 8px;/,
    );
    expect(rule(":where([data-sh-plugin]) :is(.sh-tab, .sh-pill-tab) .sh-count")).toMatch(
      /color: var\(--sh-text-faint\);/,
    );
  });

  it("draws the client's menu title, the lines between groups and the tones", () => {
    expect(rule(":where([data-sh-plugin]) .sh-choice-list__title")).toMatch(
      /font-size: var\(--sh-fs-heading\); line-height: var\(--sh-lh-lg\); font-weight: 500; text-align: center;/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-choice-list__line")).toMatch(
      /height: 2px; background: #000;/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-choice")).toMatch(/min-height: 48px;/);
    expect(rule(":where([data-sh-plugin]) .sh-choice__desc")).toMatch(/-webkit-line-clamp: 2;/);
    for (const [tone, token] of [
      ["danger", "--sh-menu-danger"],
      ["ok", "--sh-menu-ok"],
      ["accent", "--sh-menu-accent"],
    ]) {
      expect(base, tone).toMatch(
        new RegExp(
          `\\.sh-choice\\[data-sh-tone="${tone}"\\]:hover \\{ background: var\\(${token}\\); \\}`,
        ),
      );
    }
  });

  it("splits navigation groups by a line in a 17 px band and grays a disabled item", () => {
    expect(rule(":where([data-sh-plugin]) .sh-nav-list__line")).toMatch(/height: 17px;/);
    expect(rule(':where([data-sh-plugin]) .sh-nav-item[aria-disabled="true"]')).toMatch(
      /color: var\(--sh-nav-disabled\);/,
    );
    expect(tokens).toMatch(/--sh-nav-disabled: #414141;/);
    expect(rule(':where([data-sh-plugin][data-sh-surface="page"]) .sh-nav-list')).toMatch(
      /padding-top: 40px; background: var\(--sh-nav-bg\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-page__nav")).toMatch(
      /flex: 0 0 var\(--sh-nav-col-w\);[^}]*background: var\(--sh-nav-bg\);/,
    );
  });

  it("turns the loading ring in the client's four sizes, over the gray at 60 %", () => {
    expect(rule(":where([data-sh-plugin]) .sh-spinner")).toMatch(
      /width: 24px; height: 24px;[^}]*border: 3px solid rgba\(103, 112, 123, 0\.6\); border-top-color: var\(--sh-accent\);/,
    );
    for (const [size, px, border] of [
      ["xs", 13, 1],
      ["sm", 18, 2],
      ["lg", 36, 5],
    ]) {
      expect(rule(`:where([data-sh-plugin]) .sh-spinner[data-sh-size="${size}"]`)).toMatch(
        new RegExp(`width: ${px}px; height: ${px}px; border-width: ${border}px;`),
      );
    }
    expect(rule(":where([data-sh-plugin]) .sh-progress")).toMatch(
      /border-radius: var\(--sh-radius-xs\);/,
    );
  });

  it("draws the warning box as the client's panel, its icon and border in its tone", () => {
    const banner = rule(":where([data-sh-plugin]) .sh-banner");
    expect(banner).toMatch(/border: 1px solid var\(--sh-tone\);/);
    expect(banner).toMatch(/background: var\(--sh-row-panel\);/);
    expect(banner).not.toMatch(/border-left/);
    expect(rule(":where([data-sh-plugin]) .sh-banner__icon")).toMatch(/color: var\(--sh-tone\);/);
  });

  it("keeps the ok tone the client's green, the color of its check", () => {
    expect(tokens).toMatch(/--sh-ok: #59bf40;/);
    expect(tokens).toMatch(/--sh-check: #59bf40;/);
  });

  it("shows a primary button's own focus, and the accent at 49 % under the pointer", () => {
    expect(base).not.toMatch(/\.sh-btn\[data-sh-variant="primary"\] \{/);
    expect(base).toMatch(
      /\.sh-btn\[data-sh-variant="primary"\]:hover \{[^}]*background: color-mix\(in srgb, var\(--sh-accent\) 49%, transparent\);/,
    );
  });

  it("fades a disabled button over the disabled ground, black when focused", () => {
    expect(rule(':where([data-sh-plugin]) .sh-btn[aria-disabled="true"]')).toMatch(
      /background: var\(--sh-disabled-bg\);/,
    );
    expect(rule(':where([data-sh-plugin]) [aria-disabled="true"]')).toMatch(/opacity: 0\.4;/);
    expect(
      rule(
        ':where([data-sh-plugin]) .sh-btn[aria-disabled="true"]:is(.sh-focus, .gpfocus, :focus-visible)',
      ),
    ).toMatch(/background: #000;/);
  });

  it("keeps room around the modal body so focus at its edges shows", () => {
    expect(rule(":where([data-sh-plugin]) .sh-modal__body")).toMatch(
      /overflow-y: auto;\s*margin: -4px; padding: 4px;/,
    );
  });

  it("declares the shadow and motion tokens, the same in both densities", () => {
    const root = block(":where(:root)");
    for (const [name, shadow] of [
      ["--sh-focus-lift", "0 4px 4px rgba(0, 0, 0, 0.25)"],
      ["--sh-knob-shadow", "0 0 5px rgba(0, 0, 0, 0.35)"],
      ["--sh-elevation-1", "2px 2px 4px rgba(0, 0, 0, 0.25)"],
      ["--sh-elevation-2", "5px 5px 6px rgba(0, 0, 0, 0.25)"],
      ["--sh-lift-shadow", "0 4px 8px rgba(0, 0, 0, 0.25)"],
      ["--sh-ease", "120ms ease-out"],
      ["--sh-motion-quick", "100ms ease-out"],
      ["--sh-motion-control", "200ms ease-out"],
      ["--sh-motion-knob", "200ms cubic-bezier(0.1, 0.12, 0.53, 1.72)"],
      ["--sh-motion-enter", "500ms cubic-bezier(0.17, 0.45, 0.14, 0.83)"],
      ["--sh-motion-lift", "600ms cubic-bezier(0, 0.73, 0.48, 1)"],
    ]) {
      expect(value(root, name), name).toBe(shadow);
      expect(value(block(COMPACT), name), name).toBeUndefined();
    }
    expect(rule(":where([data-sh-plugin]) .sh-row")).toMatch(
      /animation: sh-enter var\(--sh-motion-enter\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-choice")).toMatch(
      /animation: sh-enter var\(--sh-motion-enter\);/,
    );
  });

  it("offers the text classes on the tokens", () => {
    expect(rule(":where([data-sh-plugin]) .sh-text-title")).toMatch(
      /font-size: var\(--sh-fs-xl\); line-height: var\(--sh-lh-xl\); font-weight: 700; color: var\(--sh-text-strong\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-text-heading")).toMatch(/font-weight: 500;/);
    expect(rule(":where([data-sh-plugin]) .sh-text-body")).toMatch(/color: var\(--sh-text\);/);
    expect(rule(":where([data-sh-plugin]) .sh-text-desc")).toMatch(/color: var\(--sh-text-dim\);/);
    expect(rule(":where([data-sh-plugin]) .sh-text-note")).toMatch(
      /color: var\(--sh-text-faint\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-truncate")).toMatch(
      /overflow: hidden; text-overflow: ellipsis; white-space: nowrap;/,
    );
  });

  it("wraps a row's label onto lines of its own height, with no clamp", () => {
    const label = rule(":where([data-sh-plugin]) .sh-row__label");
    expect(label).toMatch(/line-height: var\(--sh-lh-md\); overflow-wrap: anywhere;/);
    expect(label).not.toMatch(/white-space|text-overflow|line-clamp|overflow: hidden/);
    expect(value(block(NATIVE), "--sh-lh-md")).toBe("20px");
    expect(value(block(COMPACT), "--sh-lh-md")).toBe("17px");
    // The description sits under the last line, at the gap the client leaves.
    expect(rule(":where([data-sh-plugin]) .sh-row__text")).toMatch(
      /flex-direction: column; gap: var\(--sh-gap-xs\);/,
    );
    expect(tokens).toMatch(/--sh-gap-xs: 4px;/);
  });

  it("keeps the name of a list item, and a label left under 120 px, on one line", () => {
    const cut = /\{ overflow: hidden; text-overflow: ellipsis; white-space: nowrap; \}/;
    const names = ":is(.sh-reorder, .sh-plugin-row, .sh-result-row) .sh-row__label";
    expect(base.slice(base.indexOf(names) + names.length)).toMatch(cut);
    // The text column never sizes by its label, and tells the label the width it has.
    expect(rule(":where([data-sh-plugin]) .sh-row__text")).toMatch(/container-type: inline-size;/);
    const narrow = /@container \(width < 120px\) \{([^@]*?)\n\}/.exec(base)?.[1] ?? "";
    expect(narrow.trim()).toMatch(/^:where\(\[data-sh-plugin\]\) \.sh-row__label \{/);
    expect(narrow).toMatch(cut);
  });

  it("sends a plain value under the label when the two do not fit on one line", () => {
    const row = ":is(.sh-row, .sh-row__main):has(> .sh-row__control > .sh-row__value)";
    const column = ".sh-row__text:has(~ .sh-row__control > .sh-row__value)";
    expect(rule(`:where([data-sh-plugin]) ${row}`)).toMatch(
      /flex-wrap: wrap; row-gap: var\(--sh-gap-xs\);/,
    );
    // Alone on its line the value takes the row's width at most, and wraps on the label's lines.
    expect(rule(":where([data-sh-plugin]) .sh-row__control:has(> .sh-row__value)")).toMatch(
      /flex: 0 1 auto; max-width: 100%;/,
    );
    const value = rule(":where([data-sh-plugin]) .sh-row__value");
    expect(value).toMatch(/line-height: var\(--sh-lh-md\); overflow-wrap: anywhere;/);
    expect(value).not.toMatch(/white-space|text-overflow|line-clamp|overflow: hidden/);
    // The column asks the row for its label's width, so the line breaks before a value that does
    // not fit beside the whole label; a description asks for 120 px at most, and still fills it.
    expect(rule(`:where([data-sh-plugin]) ${column}`)).toMatch(/container-type: normal;/);
    expect(rule(`:where([data-sh-plugin]) :where(${column}) > .sh-row__desc`)).toMatch(
      /max-width: 120px; min-width: 100%;/,
    );
  });

  it("keeps a slider's value whole on the baseline of its label's first line", () => {
    expect(rule(":where([data-sh-plugin]) .sh-slider__top")).toMatch(/align-items: baseline;/);
    // A container has no baseline in the client's engine, so the label's column is none here.
    expect(rule(":where([data-sh-plugin]) .sh-slider__top .sh-row__text")).toMatch(
      /container-type: normal; overflow: visible;/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-slider__value")).toMatch(/flex: 0 0 auto;/);
  });

  it("cuts the one-line places with an ellipsis: menu items, notifications, tabs and buttons", () => {
    const oneLine = /white-space: nowrap;/;
    expect(rule(":where([data-sh-plugin]) .sh-choice__label")).toMatch(
      /overflow: hidden; text-overflow: ellipsis; white-space: nowrap;/,
    );
    // A menu keeps its width whatever its labels.
    expect(rule(":where([data-sh-plugin]) .sh-choice__text")).toMatch(
      /container-type: inline-size;/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-toast__title")).toMatch(
      /overflow: hidden; text-overflow: ellipsis; white-space: nowrap;/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-notification__title")).toMatch(
      /overflow: hidden; text-overflow: ellipsis; white-space: nowrap;/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-nav-item__label")).toMatch(
      /overflow: hidden; text-overflow: ellipsis; white-space: nowrap;/,
    );
    expect(base).toMatch(/:is\(\.sh-tab, \.sh-pill-tab\) \{[^}]*white-space: nowrap;/);
    expect(rule(":where([data-sh-plugin]) .sh-chip")).toMatch(oneLine);
    expect(rule(":where([data-sh-plugin]) .sh-btn")).toMatch(oneLine);
  });

  it("moves no label with focus: no animation under a focus class, and only three motions", () => {
    const focused = Array.from(fullBase.matchAll(/([^{}]+)\{([^{}]*)\}/g)).filter(([, prelude]) =>
      /\.sh-focus|\.gpfocus|:focus/.test(prelude),
    );
    expect(focused.length).toBeGreaterThan(20);
    for (const [, prelude, body] of focused) expect(body, prelude.trim()).not.toMatch(/animation/);
    expect(Array.from(fullBase.matchAll(KEYFRAMES), (m) => m[1]).sort()).toEqual([
      "sh-enter",
      "sh-progress-slide",
      "sh-spin",
    ]);
    expect(fullBase).not.toMatch(/prefers-reduced-motion: no-preference|data-sh-long|cqw/);
  });

  it("keeps compact in whole pixels, with no text under 11 px but the slider marks", () => {
    const compact = block(COMPACT);
    for (const m of compact.matchAll(/(--sh-[a-z0-9-]+): ([^;]+);/g)) {
      for (const px of m[2].matchAll(/(\d+(?:\.\d+)?)px/g)) {
        expect(Number.isInteger(Number(px[1])), m[1]).toBe(true);
      }
      if (/^--sh-fs-/.test(m[1])) {
        expect(Number.parseInt(m[2], 10), m[1]).toBeGreaterThanOrEqual(
          m[1] === "--sh-fs-xxs" ? 10 : 11,
        );
      }
    }
  });

  it("keeps menu items and loading rings alike in both densities", () => {
    expect(rule(":where([data-sh-plugin]) .sh-choice")).toMatch(/min-height: 48px; padding: 14px;/);
    expect(rule(":where([data-sh-plugin]) .sh-spinner")).toMatch(/width: 24px; height: 24px;/);
    for (const name of ["--sh-hit-min", "--sh-radius-xs", "--sh-motion-enter"]) {
      expect(defined(block(NATIVE), "--sh-").has(name), name).toBe(false);
    }
  });

  it("draws the hub's own tick box and the client's mode cards", () => {
    expect(rule(":where([data-sh-plugin]) .sh-tick")).toMatch(
      /width: var\(--sh-icon\); height: var\(--sh-icon\);[^}]*border-radius: var\(--sh-radius-xs\); background: var\(--sh-control-bg\);/,
    );
    expect(rule(':where([data-sh-plugin]) .sh-tick[data-sh-on="true"]')).toMatch(
      /background: var\(--sh-accent\);/,
    );
    expect(base).toMatch(
      /\.sh-row:is\([^)]*\) \.sh-tick \{ box-shadow: 0 0 0 4px var\(--sh-focus-ring\); \}/,
    );
    const card = rule(":where([data-sh-plugin]) .sh-choice-card");
    expect(card).toMatch(
      /padding: var\(--sh-gap-lg\) var\(--sh-card-pad-end\) var\(--sh-gap-lg\) var\(--sh-gap-lg\);/,
    );
    expect(card).toMatch(
      /border-radius: var\(--sh-radius-card\);\s*background: var\(--sh-row-panel\);/,
    );
    expect(rule(':where([data-sh-plugin]) .sh-choice-card[aria-checked="true"]')).toMatch(
      /background: rgba\(61, 68, 80, 0\.63\);/,
    );
    expect(value(block(NATIVE), "--sh-card-pad-end")).toBe("60px");
    expect(value(block(COMPACT), "--sh-card-pad-end")).toBe("44px");
  });

  it("keeps the charts' rules still, and budgets their entry at 8 KB", () => {
    const charts = base.slice(
      base.indexOf(".sh-metric {"),
      base.indexOf("@container sh-page (max-width: 959px)"),
    );
    expect(charts.length).toBeGreaterThan(500);
    expect(charts).not.toMatch(/animation|transition/);
    expect(readFile("scripts/check-size.mjs")).toMatch(/charts: 8 \* KB,/);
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
