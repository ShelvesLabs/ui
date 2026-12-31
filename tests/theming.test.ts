import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { cx, ensureStyles } from "../src";
import { lookTokens } from "../src/provider/client-look";
import { baseCss, libraryCss, tokensCss } from "../src/css-text";
import type { ShBadgeKind, ShTagTone } from "../src";
import { readCss } from "./helpers";

// The element's own focus counts only on a stop without this mark, and the caret lights a box of
// text. One test reads each on its rules; the others read the rules without them.
const UNMARKED = ":where(:not([data-sh-target]))";
const CARET = ", :has(:where(input, textarea):focus)";
const read = (name: string) =>
  readCss(name)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split(UNMARKED)
    .join("")
    .split(CARET)
    .join("");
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
  "--sh-preview-ratio",
  "--sh-preview-max-w",
  "--sh-swatch",
  "--sh-avatar",
  "--sh-presence",
  "--sh-name",
  "--sh-composer-lines",
  "--sh-note-lines",
  "--sh-box-inner-radius",
  "--sh-place-top",
  "--sh-place-bottom",
  "--sh-card-fill",
  "--sh-card-frame-ratio",
  "--sh-card-ratio",
  "--sh-fill",
  "--sh-art",
  "--sh-at",
  "--sh-cut",
  "--sh-group-color",
  "--sh-icon-bg",
  "--sh-indent",
  "--sh-mark-box",
  "--sh-share",
  "--sh-tone",
  "--sh-switch-track",
  "--sh-hue",
  "--sh-color",
  "--sh-lo",
  "--sh-hi",
  "--sh-code-lines",
  "--sh-code-lh",
  "--sh-hold-ms",
  "--sh-table-cols",
  "--sh-per-page",
  "--sh-lines",
  "--sh-layer-cols",
  "--sh-layer-rows",
  "--sh-layer-tall",
  "--sh-layer-block",
  "--sh-ground",
  "--sh-ground-sides",
  "--sh-ground-foot",
]);

// Optional public tokens: read only with this fallback, documented in tokens.css, never declared
// there, so they follow a plugin's own override of the fallback token.
const OPTIONAL: Record<string, string> = {
  "--sh-switch-on": "--sh-accent",
  "--sh-slider-fill": "--sh-accent",
  "--sh-new-badge-bg": "--sh-accent",
  "--sh-new-badge-corner": "--sh-corner, 0",
  "--sh-tag-fill-text": "--sh-tone",
  "--sh-update": "--sh-info",
  "--sh-mark-halo": "--sh-qam-bg",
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
const ROOTS = ":where([data-sh-plugin])";
const NATIVE = ':where(:root, [data-sh-density="native"])';
const COMPACT = ':where([data-sh-density="compact"])';
const OWN_LOOK =
  ':where([data-sh-look="own"]),\n:where([data-sh-look-forced="own"]) [data-sh-look]';
const CLIENT_LOOK =
  ':where([data-sh-look="client"]),\n:where([data-sh-look-forced="client"]) [data-sh-look]';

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
  "--sh-row-h-toggle": ["42px", "36px"],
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
  "--sh-section-under-title": ["8px", "6px"],
  "--sh-section-end": ["24px", "18px"],
  "--sh-kv-h": ["36px", "28px"],
  "--sh-log-h": ["38px", "28px"],
  "--sh-card-h": ["64px", "48px"],
  "--sh-sidecar-bar-h": ["68px", "48px"],
  "--sh-icon-tile": ["30px", "24px"],
  "--sh-circle-sm": ["36px", "30px"],
  "--sh-circle-lg": ["56px", "44px"],
};

const notices = readFile("THIRD_PARTY_NOTICES");
const ICON_FILES = ["src/icons/icons.tsx"];
// Keys of the PATHS object: `  back: <path …` or `  "eye-off": (`.
const iconNames = (file: string) =>
  Array.from(readFile(file).matchAll(/^ {2}"?([a-z0-9-]+)"?: [<(]/gm), (m) => m[1]);
// Rows of the icon origin table: `  back        Tabler arrow-left …`. A row must name its source,
// or say the drawing is our own.
const iconTable = notices.slice(
  notices.indexOf("Built-in icons:"),
  notices.indexOf("Controller button marks:"),
);
const tableRows = Array.from(
  iconTable.matchAll(/^ {2}([a-z0-9-]+) {2,}(?:Lucide|Tabler|Feather|Own)/gm),
  (m) => m[1],
);

describe("Theming", () => {
  it("scopes every base rule under the zero-specificity plugin root", () => {
    const preludes = Array.from(base.matchAll(/([^{}]+)\{/g), (m) => m[1].trim()).filter(
      (p) => !p.startsWith("@"),
    );
    // The host's dialog frame is around the root it holds; the rule asks for that root inside.
    const frame = ".sh-modal-frame:has([data-sh-plugin] > .sh-modal)";
    expect(preludes.splice(preludes.indexOf(frame), 1)).toEqual([frame]);
    expect(preludes.length).toBeGreaterThan(50);
    for (const prelude of preludes) {
      for (const selector of prelude.split(/,(?![^(]*\))/)) {
        expect(selector.trim(), prelude).toMatch(/^:where\(\[data-sh-plugin/);
      }
    }
  });

  it("names pseudo-elements outside :where() and :is(), which would drop them", () => {
    const inside = /:(?:where|is)\([^{}()]*::(?:before|after)/;
    for (const css of [fullBase, tokens]) expect(css).not.toMatch(inside);
    expect(base).toMatch(
      /:where\(\[data-sh-plugin\]\) \*::before, :where\(\[data-sh-plugin\]\) \*::after \{ box-sizing: inherit; \}/,
    );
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
    expect(base).toMatch(/\[data-sh-surface="page"\]\) \{ --sh-row-h: var\(--sh-row-h-page\);/);
  });

  it("declares the look tokens only for the own look, read with the client's value as fallback", () => {
    const own = defined(block(OWN_LOOK), "--sh-");
    const client = defined(block(CLIENT_LOOK), "--sh-");
    expect(own.size).toBeGreaterThan(20);
    expect([...client].sort()).toEqual([...own].sort());
    for (const name of own) {
      expect(defined(block(":where(:root)"), "--sh-").has(name), name).toBe(false);
      expect(value(block(CLIENT_LOOK), name), name).toBe("initial");
      expect(base, name).toMatch(new RegExp(`var\\(${name}, `));
      expect(base, name).not.toMatch(new RegExp(`var\\(${name}\\)`));
    }
    expect(base).not.toMatch(/data-sh-look/);
    expect(value(block(OWN_LOOK), "--sh-seg-checked")).toBe("rgba(255, 255, 255, 0.08)");
    expect(value(block(OWN_LOOK), "--sh-btn-primary-bg")).toBe("var(--sh-accent)");
    expect(value(block(OWN_LOOK), "--sh-box-focus-ring")).toBe("0 0 0 2px var(--sh-focus)");
    expect(value(block(OWN_LOOK), "--sh-banner-border")).toBe("0 0 0 3px");
    expect(value(block(OWN_LOOK), "--sh-banner-tint")).toBe("12%");
    expect(value(block(OWN_LOOK), "--sh-knob-inset")).toBe("3px");
    expect(value(block(OWN_LOOK), "--sh-list-radius")).toBe("var(--sh-look-radius-md)");
    expect(value(block(OWN_LOOK), "--sh-slider-ends-display")).toBe("contents");
    expect(value(block(OWN_LOOK), "--sh-slider-cols")).toBe("auto auto minmax(0, 1fr) auto");
    expect(value(block(OWN_LOOK), "--sh-slider-ends-case")).toBe("none");
  });

  it("gives the own look the library's own colors, sizes and focus", () => {
    const own = (name: string) => value(block(OWN_LOOK), name);
    expect(own("--sh-look-text")).toBe("#fff");
    expect(own("--sh-look-text-dim")).toBe("rgba(255, 255, 255, 0.65)");
    expect(own("--sh-look-page-bg")).toBe("#0e1116");
    expect(own("--sh-look-control-bg")).toBe("rgba(255, 255, 255, 0.08)");
    expect(own("--sh-look-focus-bg")).toBe("rgba(255, 255, 255, 0.18)");
    expect(own("--sh-look-radius-xs")).toBe("var(--sh-corner, 4px)");
    expect(own("--sh-ctl-focus-ring")).toBe(
      "0 0 0 2px var(--sh-focus), 0 0 12px rgba(90, 160, 255, 0.6)",
    );
    expect(own("--sh-row-line")).toBe("transparent");
    expect(own("--sh-look-btn-h")).toBe("36px");
    expect(own("--sh-pick-radius")).toBe("var(--sh-look-radius-sm)");
    expect(own("--sh-look-radius-md")).toBe("var(--sh-corner, 8px)");
    expect(own("--sh-chip-radius")).toBe("var(--sh-radius-pill)");
    expect(own("--sh-seg-opt-radius")).toBe("calc(var(--sh-seg-radius) - var(--sh-seg-pad))");
    expect(own("--sh-tab-case")).toBe("none");
    expect(own("--sh-switch-grow")).toBe("8px");
    expect(own("--sh-look-slider-knob")).toBe("16px");
    expect(base).toMatch(/color: var\(--sh-look-text, var\(--sh-text\)\);/);
  });

  it("draws the conversations in the own look from the library's own tokens", () => {
    const own = (name: string) => value(block(OWN_LOOK), name);
    expect(own("--sh-look-message-text")).toBe("var(--sh-look-text)");
    expect(own("--sh-look-break-rule")).toBe("var(--sh-border-strong)");
    expect(own("--sh-look-composer-bg")).toBe("var(--sh-look-control-bg)");
    expect(own("--sh-look-send-focus-bg")).toBe("var(--sh-accent)");
    expect(own("--sh-look-icon-tab-w")).toBe("var(--sh-look-btn-h)");
    expect(own("--sh-look-typing-bg")).toMatch(/^linear-gradient\(0deg, var\(--sh-look-qam-bg\)/);
    expect(base).toMatch(/background: var\(--sh-look-break-rule, rgba\(79, 82, 87, 0\.5\)\);/);
    expect(base).toMatch(/color: var\(--sh-look-composer-text, #aaa\);/);
    expect(base).toMatch(
      /background: var\(--sh-look-send-focus-bg, #fff\); color: var\(--sh-look-send-focus-text, #000\);/,
    );
  });

  it("reads the theme's corner on each root, where a host sets it", () => {
    const again = defined(block(ROOTS), "--sh-");
    expect([...again].sort()).toEqual([
      "--sh-layer-card-radius",
      "--sh-radius-lg",
      "--sh-radius-md",
      "--sh-radius-sm",
      "--sh-radius-xs",
    ]);
    for (const name of again) {
      expect(value(block(ROOTS), name), name).toBe(value(block(":where(:root)"), name));
    }
    expect(value(block(ROOTS), "--sh-radius-md")).toBe("var(--sh-corner, 2px)");
    expect(value(block(ROOTS), "--sh-layer-card-radius")).toBe("var(--sh-radius-md)");
  });

  it("declares the density sizes for native on the root and for compact on its attribute", () => {
    const preludes = Array.from(tokens.matchAll(/([^{}]+)\{/g), (m) => m[1].trim());
    expect(preludes).toEqual([":where(:root)", ROOTS, NATIVE, COMPACT, OWN_LOOK, CLIENT_LOOK]);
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

  it("reads no variable but its own tokens, the client's colors and its group's reach", () => {
    const read = (css: string) => Array.from(css.matchAll(/var\((--[a-z0-9-]+)/g), (m) => m[1]);
    const outside = [...read(tokens), ...read(fullBase)].filter(
      (name) => !name.startsWith("--sh-"),
    );
    // The reach is what the client's group gives its fields over its inset; the rows take it too.
    expect(new Set(outside)).toEqual(
      new Set(["--color-accent-8", "--color-blue-8", "--field-negative-horizontal-margin"]),
    );
  });

  it("tints the soft accent from the accent, so a host's or a theme's accent reaches it", () => {
    expect(declaration(tokens, "--sh-accent-soft")).toBe(
      "color-mix(in srgb, var(--sh-accent) 18%, transparent)",
    );
  });

  it("fills a switch that is on, a tick, the chosen segment and the slider from the accent", () => {
    const fills = {
      '.sh-switch[data-sh-on="true"]': "var(--sh-switch-on, var(--sh-accent))",
      '.sh-tick[data-sh-on="true"]': "var(--sh-accent)",
      ".sh-slider__fill": "var(--sh-slider-fill, var(--sh-accent))",
    };
    for (const [selector, fill] of Object.entries(fills))
      expect(rule(`:where([data-sh-plugin]) ${selector}`), selector).toContain(
        `background: ${fill}`,
      );
    expect(rule(':where([data-sh-plugin]) .sh-segmented__opt[aria-checked="true"]')).toContain(
      "var(--sh-seg-checked, radial-gradient(color-mix(in srgb, var(--sh-accent) 73%, transparent), var(--sh-accent)))",
    );
    expect(
      rule(':where([data-sh-plugin]) .sh-choice-card[aria-checked="true"] .sh-choice-card__marker'),
    ).toContain("background: var(--sh-accent)");
  });

  it("draws a switch's off track and its knobs from optional tokens, the client's by default", () => {
    expect(rule(":where([data-sh-plugin]) .sh-switch")).toContain(
      "background: var(--sh-switch-track, var(--sh-switch-off, var(--sh-look-control-bg, var(--sh-control-bg))))",
    );
    expect(rule(":where([data-sh-plugin]) .sh-switch::after")).toContain(
      "background: var(--sh-switch-knob, #fff)",
    );
    expect(rule(':where([data-sh-plugin]) .sh-switch[data-sh-on="true"]::after')).toContain(
      "background: var(--sh-switch-knob-on, var(--sh-switch-knob, #fff))",
    );
    const shTokens = defined(tokens, "--sh-");
    for (const name of ["--sh-switch-off", "--sh-switch-knob", "--sh-switch-knob-on"]) {
      expect(shTokens.has(name), name).toBe(false);
      expect(readCss("tokens.css"), name).toContain(name);
    }
  });

  it("draws buttons and focused rows from optional tokens a client look fills", () => {
    const focusedRow =
      ":where([data-sh-plugin]) .sh-row:is(.sh-focus, .gpfocus, .sh-focus-within, .gpfocuswithin, :focus-within)";
    expect(rule(":where([data-sh-plugin]) .sh-btn")).toContain(
      "background: var(--sh-look-control-bg, var(--sh-button-bg, var(--sh-control-bg))); color: var(--sh-look-text, var(--sh-button-text, var(--sh-text)))",
    );
    expect(rule(`${focusedRow} .sh-row__desc`)).toContain(
      "color: var(--sh-look-text, var(--sh-focus-text-dim, var(--sh-text)))",
    );
    expect(rule(`${focusedRow} .sh-switch::after`)).toContain(
      "border: var(--sh-row-knob-edge, var(--sh-focus-knob-border, 2px solid var(--sh-focus-knob-edge)))",
    );
    expect(base).toContain("color: var(--sh-focus-text, var(--sh-text-strong));");
    const shTokens = defined(tokens, "--sh-");
    const optional = [
      "--sh-button-bg",
      "--sh-button-text",
      "--sh-focus-text",
      "--sh-focus-text-dim",
    ];
    for (const name of [...optional, "--sh-focus-knob-border"]) {
      expect(shTokens.has(name), name).toBe(false);
      expect(readCss("tokens.css"), name).toContain(name);
    }
  });

  it("draws a pressed button as a focused one, as the client does", () => {
    expect(base).toContain(
      ':where([data-sh-plugin]) .sh-btn:where(:not([aria-disabled="true"]):active) {\n  outline: none; box-shadow: var(--sh-ctl-focus-ring, none); background: var(--sh-ctl-focus-bg, var(--sh-focus));',
    );
  });

  it("shows the client's focus class on the library's own pieces", () => {
    const focus = ".gpfocus";
    for (const piece of [
      ".sh-segmented__opt",
      ".sh-pill-tab",
      ".sh-tab",
      ".sh-btn",
      ".sh-circle-btn",
    ])
      expect(base, piece).toMatch(new RegExp(`:is\\([^)]*\\${piece}[,)][^{]*\\${focus}`));
    for (const selector of [".sh-tick", ".sh-switch", ".sh-choice-card:is("])
      expect(base, selector).toMatch(
        new RegExp(
          `\\.gpfocus[^{]*${selector.replace(/[.(:]/g, "\\$&")}|${selector.replace(/[.(:]/g, "\\$&")}[^{]*\\.gpfocus`,
        ),
      );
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
      const names = Array.from(css.matchAll(/(?<![\w-])(--[a-zA-Z0-9-]+)\s*:/g), (m) => m[1]);
      expect(names.filter((name) => !name.startsWith("--sh-"))).toEqual(
        css === base
          ? ["--field-negative-horizontal-margin", "--field-negative-horizontal-margin"]
          : [],
      );
    }
  });

  it("sets the client's own property only on a lent toggle row and a raw client field", () => {
    const setting = base.match(/[^{}]+\{[^{}]*--field-negative-horizontal-margin:[^{}]*\}/g) ?? [];
    const selectors = setting.map((text) => text.split("{")[0].trim().replace(/\s+/g, " "));
    expect(selectors).toEqual([
      ':where([data-sh-plugin][data-sh-surface="qam"]) .sh-member-row--switch',
      ':where([data-sh-plugin]) .sh-section-rows > :not([class^="sh-"], [class*=" sh-"]),' +
        " :where([data-sh-plugin]) .sh-section-rows" +
        ' > [class]:not([class^="sh-"], [class*=" sh-"]),' +
        " :where([data-sh-plugin]) .sh-section:not([data-sh-variant])" +
        ' > :not([class^="sh-"], [class*=" sh-"])',
    ]);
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

  it("counts the element's own focus only on a stop no focus target drew", () => {
    const rules = readCss("base.css")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .split("}")
      .map((one) => one.split("{")[0])
      .filter((selector) => /:focus-(visible|within)/.test(selector));
    expect(rules.length).toBeGreaterThan(80);
    // The rule that drops a clicked stop's ring, and a button the D-pad does not reach.
    const apart = [".sh-focusable, .sh-tile):focus:not(", ".sh-composer__send"];
    for (const selector of rules.filter((one) => !apart.some((known) => one.includes(known))))
      expect(selector.split(UNMARKED).join("*"), selector).not.toMatch(
        /:focus-(visible|within)(?!\*)/,
      );
    expect(readCss("base.css")).toContain(
      ":where([data-sh-plugin]) :where([data-sh-target]) { outline: none; }",
    );
  });

  it("marks states by shape", () => {
    expect(base).toMatch(/\.sh-dot\[data-sh-state="warning"\] \{[^}]*transform: rotate\(45deg\)/);
    expect(base).toMatch(/\.sh-dot\[data-sh-state="danger"\] \{[^}]*border-radius: 1px/);
    expect(base).toMatch(/\.sh-dot\[data-sh-state="off"\] \{[^}]*box-shadow: inset 0 0 0 2px/);
  });

  it("marks a selected tab or option in 15 % white and a selected list item by the accent", () => {
    expect(tokens).toMatch(/--sh-control-bg: rgba\(255, 255, 255, 0\.15\);/);
    const pill =
      "\\{ background: var\\(--sh-look-control-bg, var\\(--sh-control-bg\\)\\); color: var\\(--sh-text-strong\\); \\}";
    expect(base).toMatch(new RegExp(`\\.sh-segmented__opt\\[aria-checked="true"\\] ${pill}`));
    expect(base).toMatch(
      /\.sh-pill-tab\)\[aria-selected="true"\] \{\s*background: var\(--sh-tab-selected-bg, var\(--sh-control-bg\)\); color: var\(--sh-text-strong\);/,
    );
    // A selected or checked item is told by its fill and text, never by a colored line.
    for (const css of [tokens, base]) {
      expect(css).not.toMatch(/inset 0 -\d+px 0 var\(--sh-accent\)/);
      expect(css).not.toMatch(/--sh-(seg-checked|tab-selected)-mark|--sh-chosen-ring/);
    }
    for (const selected of base.matchAll(
      /\[(?:aria-(?:checked|selected)|data-sh-selected)="true"\][^{]*\{[^}]*\}/g,
    ))
      expect(selected[0]).not.toMatch(/(box-shadow|border[a-z-]*):[^;]*var\(--sh-accent\)/);
    for (const [item, accent] of [
      ['.sh-row[data-sh-selected="true"]', "--sh-accent"],
      ['.sh-nav-item:is([aria-selected="true"], [aria-current="true"])', "--sh-nav-accent"],
    ]) {
      const rule = new RegExp(
        `${item.replace(/[.[\]()]/g, "\\$&")} \\{[^}]*color: var\\(--sh-text-strong\\);[^}]*` +
          `color-mix\\(in srgb, var\\(${accent}\\) 22%, transparent\\), transparent\\)`,
      );
      expect(base, item).toMatch(rule);
    }
  });

  it("keeps a theme's highlight on the switch, the slider and the new badge, not on the accent", () => {
    const look = { accent: "#ff00aa", accentImage: "linear-gradient(#ff00aa, #00aaff)" };
    expect(lookTokens({ ...look, toggle: { fillImage: look.accentImage } })).toEqual({
      "--sh-slider-fill": look.accentImage,
      "--sh-new-badge-bg": look.accentImage,
      "--sh-switch-on": look.accentImage,
    });
    expect(declaration(tokens, "--sh-accent")).toBe(
      "var(--color-accent-8, var(--color-blue-8, #1a9fff))",
    );
    for (const selector of [
      '.sh-tag[data-sh-tone="accent"]',
      ".sh-progress__fill",
      ".sh-bar-list__bar",
    ])
      expect(rule(`:where([data-sh-plugin]) ${selector}`), selector).toMatch(/var\(--sh-accent\)/);
  });

  it("draws the new badge as the client does, in its sizes in both densities", () => {
    const badge = rule(":where([data-sh-plugin]) .sh-new-badge");
    for (const part of [
      "box-sizing: border-box",
      "padding: var(--sh-new-badge-pad)",
      "border-radius: var(--sh-new-badge-corner, var(--sh-corner, 0))",
      "background: var(--sh-new-badge-bg, var(--sh-accent))",
      "color: var(--sh-text-on-accent)",
      "font-size: var(--sh-fs-xxs)",
      "line-height: var(--sh-new-badge-lh)",
      "text-transform: uppercase",
    ])
      expect(badge).toContain(part);
    const root = block(":where(:root)");
    expect(value(root, "--sh-new-badge-lh")).toBe("20px");
    expect(value(root, "--sh-new-badge-pad")).toBe("2px 12px");
    expect(value(root, "--sh-new-badge-shadow")).toBe("0 1px 8px #253553");
    expect(DENSITY_TABLE["--sh-fs-xxs"]).toEqual(["10px", "10px"]);
  });

  it("draws the navigation in the client's own accent, which a client look does not replace", () => {
    expect(declaration(tokens, "--sh-nav-accent")).toBe(
      "var(--color-accent-8, var(--color-blue-8, #1a9fff))",
    );
    const navRules = Array.from(base.matchAll(/[^{}]*\.sh-nav-item[^{]*\{[^}]*\}/g), (m) => m[0]);
    expect(navRules.length).toBeGreaterThan(0);
    for (const rule of navRules) expect(rule).not.toMatch(/var\(--sh-accent\)/);
    expect(navRules.join("\n")).toMatch(/border-inline-start-color: var\(--sh-nav-accent\)/);
    expect(JSON.stringify(lookTokens({ accent: "#ff00aa" }))).not.toMatch(/--sh-nav-accent/);
  });

  it("shows focus as a band, a white fill or a gray ring, never a glow", () => {
    expect(base).toMatch(
      /\.sh-notification, \.sh-notice\):is\(\.sh-focus, \.gpfocus, \.sh-focus-within, \.gpfocuswithin, :focus-within\) \{[^}]*background-color: var\(--sh-look-focus-bg, var\(--sh-focus-bg\)\)/,
    );
    expect(base).toMatch(
      /\.sh-choice:is\(\.sh-focus, \.gpfocus, :focus-visible\) \{[^}]*background: var\(--sh-focus\); color: var\(--sh-menu-text-on-focus\);/,
    );
    expect(base).toMatch(
      /\.sh-btn\[data-sh-variant="primary"\]:is\(\.sh-focus, \.gpfocus, :focus-visible\) \{\s*background: var\(--sh-btn-primary-focus-bg, var\(--sh-accent\)\);/,
    );
    expect(base).toMatch(
      /\.sh-nav-item:is\(\.sh-focus, \.gpfocus, :focus-visible\) \{[^}]*border-inline-start-color: var\(--sh-nav-accent\);[^}]*var\(--sh-nav-accent\) 40%/,
    );
    expect(base).toMatch(
      /:is\(\.sh-btn, \.sh-circle-btn, \.sh-chip, \.sh-tab, \.sh-pill-tab, \.sh-segmented__opt, \.sh-launch\):is\(\.sh-focus, \.gpfocus, :focus-visible\),[^{]*\{[^}]*box-shadow: var\(--sh-ctl-focus-ring, none\); background: var\(--sh-ctl-focus-bg, var\(--sh-focus\)\); color: var\(--sh-ctl-focus-text, var\(--sh-text-on-focus\)\);/,
    );
    expect(base).toMatch(
      /\) \.sh-switch \{\s*--sh-switch-track: var\(--sh-row-switch-track, var\(--sh-focus-track\)\);\s*box-shadow: var\(--sh-row-switch-ring, 0 0 0 4px var\(--sh-focus-ring\)\);/,
    );
    expect(base).toMatch(
      /\) \.sh-switch::after \{[^}]*width: var\(--sh-row-knob-size, calc\(var\(--sh-knob\) \+ 4px\)\);[^}]*border: var\(--sh-row-knob-edge, var\(--sh-focus-knob-border, 2px solid var\(--sh-focus-knob-edge\)\)\);/,
    );
    expect(base).toMatch(
      /\) \.sh-pill \{\s*background: var\(--sh-focus\); color: var\(--sh-text-on-focus\); box-shadow: var\(--sh-focus-lift\);/,
    );
    expect(base).toMatch(
      /\.sh-row:is\([^)]*\) \{ border-radius: var\(--sh-look-radius-xs, var\(--sh-radius-xs\)\); \}/,
    );
    expect(tokens).toMatch(/--sh-focus-track: #23262e;/);
    expect(tokens).toMatch(/--sh-focus-knob-edge: #67707b;/);
    expect(tokens).toMatch(/--sh-focus-lift: 0 4px 4px rgba\(0, 0, 0, 0\.25\);/);
    expect(tokens).toMatch(/--sh-focus-bg: rgba\(255, 255, 255, 0\.15\);/);
    expect(tokens).toMatch(/--sh-text-on-focus: #23262e;/);
    // The glow is the library's own look only: declared under it, and read with no glow as fallback.
    expect(tokens.slice(0, tokens.indexOf(OWN_LOOK))).not.toMatch(/glow/);
    expect(base.match(/var\(--sh-focus-glow, [^)]*\)/g)).toEqual([
      "var(--sh-focus-glow, 0 0 transparent)",
    ]);
  });

  it("marks a chosen card or tile in 15 % white with the green check", () => {
    expect(tokens).toMatch(/--sh-check: #59bf40;/);
    expect(tokens).toMatch(/--sh-card-focus: #383a41;/);
    expect(base).toMatch(
      /:is\(\.sh-item-card__check, \.sh-tile__check\) \{[^}]*color: var\(--sh-look-check, var\(--sh-check\)\);/,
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

  it("draws a toggle row as the client's only in a panel, in the client's look", () => {
    const panel = ':where([data-sh-plugin][data-sh-surface="qam"])';
    expect(rule(`${panel} [role="switch"] > .sh-row__control`)).toMatch(
      /align-self: var\(--sh-switch-align, flex-start\); margin-inline-start: var\(--sh-switch-gap, var\(--sh-switch-room\)\);/,
    );
    expect(rule(`${panel} :is(.sh-row, .sh-row__main)[role="switch"]`)).toMatch(
      /flex-wrap: var\(--sh-toggle-wrap, wrap\); align-content: center;/,
    );
    expect(rule(`${panel} .sh-row:where(:has(> [role="switch"]))`)).toMatch(
      /min-height: var\(--sh-toggle-h, var\(--sh-row-h-toggle\)\);/,
    );
    // The library's own look keeps the switch in the row's middle and the row's own height.
    const own = block(OWN_LOOK);
    expect(value(own, "--sh-toggle-h")).toBe("var(--sh-row-h)");
    expect(value(own, "--sh-switch-align")).toBe("center");
    expect(value(own, "--sh-switch-gap")).toBe("0px");
    expect(value(own, "--sh-pick-row-gap")).toBe("4px");
    // No rule moves a switch outside a panel.
    const switches = base.match(/^.*\[role="switch"\].*\{/gm) ?? [];
    for (const selector of switches) expect(selector).toContain('data-sh-surface="qam"');
  });

  it("focuses an item card by the lighter panel, and a tile and the pickers' areas by a white ring", () => {
    expect(base).toMatch(
      /\.sh-item-card:is\([^)]*\) \{\s*background-color: var\(--sh-card-focus-bg, var\(--sh-card-focus\)\);/,
    );
    expect(base).toMatch(
      /:is\(\.sh-focusable, \.sh-tile, \.sh-color-area, \.sh-hue, \.sh-rating, \.sh-code__body\):is\(\.sh-focus, \.gpfocus, :focus-visible\) \{\s*outline: none;\s*box-shadow: 0 0 0 2px var\(--sh-focus\), var\(--sh-focus-glow, 0 0 transparent\);/,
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
      /\.sh-slider__thumb \{[^}]*width: var\(--sh-look-slider-knob, var\(--sh-slider-knob\)\); height: var\(--sh-look-slider-knob, var\(--sh-slider-knob\)\);/,
    );
    expect(base).toMatch(
      /\.sh-slider__ends \{[^}]*line-height: var\(--sh-slider-ends-size, var\(--sh-fs-xxs\)\);\s*font-weight: var\(--sh-slider-ends-weight, 700\); letter-spacing: var\(--sh-slider-ends-spacing, 0\.5px\);/,
    );
    expect(base).toMatch(
      /\.sh-section__title \{\s*font-size: var\(--sh-section-title-size, var\(--sh-fs-md\)\); font-weight: var\(--sh-section-title-weight, 600\); line-height: var\(--sh-lh-lg\);\s*letter-spacing: var\(--sh-section-title-spacing, 0\.5px\);/,
    );
    expect(tokens).toMatch(/--sh-nav-pad-x: 24px;/);
    expect(base).toMatch(/\.sh-nav-item \{[^}]*padding: var\(--sh-pad-y\) var\(--sh-nav-pad-x\);/);
  });

  it("draws text in the client's gray at rest and titles in white", () => {
    expect(tokens).toMatch(/--sh-text: #dcdedf;/);
    expect(tokens).toMatch(/--sh-text-strong: #fff;/);
    for (const title of [".sh-qam-header__title", ".sh-page__title", ".sh-modal__title"]) {
      expect(base, title).toMatch(
        new RegExp(
          `\\${title} \\{[^}]*color: var\\(--sh-title-color, var\\(--sh-text-strong\\)\\)`,
        ),
      );
    }
    expect(base).toMatch(
      /\.sh-section__title \{[^}]*text-transform: uppercase; color: var\(--sh-title-color, var\(--sh-section-title-color, var\(--sh-look-text-faint, var\(--sh-text-faint\)\)\)\);/,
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
      /:is\(\.sh-collapsible, \.sh-sidecar, \.sh-modal\) \.sh-row::after \{ content: none; \}/,
    );
    for (const part of [".sh-chip", ".sh-circle-btn"]) {
      expect(base, part).toMatch(
        new RegExp(`\\${part} \\{[^}]*background: var\\(--sh-surface-hi\\);`),
      );
    }
    expect(base).toMatch(
      /\.sh-item-card \{[^}]*border-radius: var\(--sh-look-radius-md, var\(--sh-radius-md\)\);/,
    );
  });

  it("lets a root in a tab follow the tab's color and font, painting nothing", () => {
    expect(rule(':where([data-sh-plugin][data-sh-surface="strip"])')).toMatch(
      /\{\s+display: inline-flex; align-self: center; color: inherit; font: inherit;\s+$/,
    );
  });

  it("cuts a tab's icon around the dot, which loses its ring, and rings a pill", () => {
    expect(rule(":where([data-sh-plugin]) .sh-marked-icon__icon[data-sh-cut]")).toMatch(
      /mask-image: radial-gradient\(circle at calc\(100% - var\(--sh-mark-box\) \/ 6\) calc\(var\(--sh-mark-box\) \/ 6\), transparent/,
    );
    expect(rule(':where([data-sh-plugin]) .sh-marked-icon[data-sh-size="strip"] .sh-dot')).toMatch(
      /--sh-mark-halo: transparent;/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-marked-icon__mark")).toMatch(
      /box-shadow: 0 0 0 1\.5px var\(--sh-mark-halo, var\(--sh-qam-bg\)\);/,
    );
  });

  it("leaves a Quick Access panel transparent and paints pages in the client's color", () => {
    expect(tokens).toMatch(/--sh-panel-bg: transparent;/);
    expect(base).toMatch(
      /\[data-sh-surface="qam"\]\) \{[^}]*background: var\(--sh-ground-paint, var\(--sh-panel-bg\)\); \}/,
    );
    expect(tokens).toMatch(/--sh-page-bg: #0e141b;/);
    expect(tokens).toMatch(/--sh-page-gradient: radial-gradient\(at 0 0, #060a0e, #0e141b\);/);
    expect(base).toMatch(
      /\.sh-page \{[^}]*background-color: var\(--sh-look-page-bg, var\(--sh-page-bg\)\); background-image: var\(--sh-ground-paint, var\(--sh-look-page-gradient, var\(--sh-page-gradient\)\)\);/,
    );
  });

  it("separates panel rows by an inset hairline and insets buttons in a section", () => {
    expect(base).toMatch(
      /\[data-sh-surface="qam"\]\) \.sh-row::after \{[^}]*bottom: 0; left: var\(--sh-pad-x\); right: var\(--sh-pad-x\); height: 1px;/,
    );
    expect(base).toMatch(
      /:is\(\.sh-section, \.sh-section-rows\) > :is\(\.sh-btn, \.sh-btn-set, \.sh-member-button\) \{ margin: 10px var\(--sh-pad-x\); \}/,
    );
    expect(tokens).toMatch(/--sh-pad-x: 16px;/);
  });

  it("frames a lent row, button and text box with the inset of the library's own", () => {
    const inset = (css: string) => [
      css.match(/padding-inline-start: [^;]+;/)?.[0],
      css.match(/margin-block-end: [^;]+;/)?.[0],
    ];
    const scope = ":where([data-sh-plugin])";
    const page = ':where([data-sh-plugin][data-sh-surface="page"])';
    expect(inset(rule(`${scope} .sh-member-row`))[0]).toBe(inset(rule(`${scope} .sh-row`))[0]);
    expect(inset(rule(`${page} .sh-member-row`))).toEqual(inset(rule(`${page} .sh-row`)));
    // In a panel the end inset is the row's, less the room a toggle row's switch keeps inside the
    // member.
    expect(rule(`${scope} .sh-member-row`)).toMatch(
      /padding-inline-end: calc\(var\(--sh-pad-x\) - var\(--sh-member-room, 0px\)\);/,
    );
    expect(rule(`${scope} .sh-member-row--switch`)).toMatch(/--sh-member-room: 4px;/);
    for (const level of ["1", "2", "3"]) {
      expect(base).toContain(
        `:is(.sh-row, .sh-member-row, .sh-status)[data-sh-indent="${level}"] { --sh-indent: ${level}; }`,
      );
    }
    for (const holder of [":is(.sh-section, .sh-section-rows)", ".sh-collapsible__content"]) {
      expect(base).toContain(
        `${holder} > :is(.sh-btn, .sh-btn-set, .sh-member-button) { margin: 10px var(--sh-pad-x); }`,
      );
    }
    expect(base).toContain(
      ":is(.sh-section, .sh-section-rows, .sh-collapsible__content) > .sh-input { margin: 8px var(--sh-pad-x); }",
    );
    expect(base).toContain(
      ".sh-collapsible--box .sh-collapsible__content > :is(.sh-btn, .sh-btn-set, .sh-member-button) { margin: 0; }",
    );
    expect(base).toContain(
      ".sh-collapsible--box .sh-collapsible__content > .sh-input { margin: 0; }",
    );
  });

  it("insets a tag picker, a rating and a copy button straight in a section as rows are", () => {
    const holders = ":is(.sh-section, .sh-section-rows, .sh-collapsible__content)";
    const boxed = ".sh-collapsible--box .sh-collapsible__content";
    expect(base).toContain(
      `${holders} > :is(.sh-tags, .sh-rating) { margin-inline: var(--sh-pad-x); }`,
    );
    expect(base).toContain(`${boxed} > :is(.sh-tags, .sh-rating) { margin-inline: 0; }`);
    expect(base).toContain(`${holders} > .sh-copy { margin: 10px var(--sh-pad-x); }`);
    expect(base).toContain(`${boxed} > .sh-copy { margin: 0; }`);
  });

  it("leaves the client's bars' room at a page's top and end and scrolls focus clear of both", () => {
    expect(declaration(tokens, "--sh-bar-top")).toBe("40px");
    expect(declaration(tokens, "--sh-bar-bottom")).toBe("42px");
    expect(base).toMatch(/\.sh-page__header \{[^}]*padding: var\(--sh-bar-top\) 24px 8px;/);
    expect(base).toMatch(
      /\.sh-page__body \{[^}]*padding: 8px 36px var\(--sh-bar-bottom\); scroll-padding-block-end: calc\(var\(--sh-bar-bottom\) \+ 8px\);/,
    );
    expect(base).toMatch(
      /\.sh-page__body :where\(\*\) \{ scroll-margin-block: calc\(var\(--sh-bar-top\) \+ 8px\) calc\(var\(--sh-bar-bottom\) \+ 8px\); \}/,
    );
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

  it("gives a filled tag a fill and letters of its own, and no other tag", () => {
    const filled = rule(":where([data-sh-plugin]) .sh-tag[data-sh-filled]");
    expect(filled).toMatch(/color: var\(--sh-tag-fill-text, var\(--sh-tone\)\);/);
    expect(filled).toMatch(
      /background: var\(--sh-tag-fill, color-mix\(in srgb, var\(--sh-tone\) 16%, transparent\)\);/,
    );
    expect(base.split(filled).join("")).not.toContain("--sh-tag-fill");
    expect(defined(tokens, "--sh-").has("--sh-tag-fill")).toBe(false);
    expect(readCss("tokens.css")).toContain("--sh-tag-fill ");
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
    expect(rule(`${qam} .sh-row:is([data-sh-line="none"], [data-sh-line="top"])::after`)).toMatch(
      /content: none;/,
    );
    expect(rule(`:where([data-sh-plugin]) .sh-row[data-sh-line="top"]`)).toMatch(
      /border-top: 1px solid/,
    );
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
      /border-radius: var\(--sh-box-radius, var\(--sh-look-radius-xs, var\(--sh-radius-xs\)\)\); background-color: var\(--sh-row-panel\);/,
    );
    expect(tokens).toMatch(/--sh-row-panel: #23262e;/);
    expect(base).toMatch(
      /\[data-sh-surface="page"\]\) \.sh-row:is\([^)]*\) \{[^}]*background-color: var\(--sh-page-row-focus-bg, var\(--sh-card-focus\)\); box-shadow: var\(--sh-box-focus-ring, none\);/,
    );
    // The client's page rows keep their label as it is; only the own look's weight reads there.
    expect(base.match(/\[data-sh-surface="page"\]\) \.sh-row__label \{[^}]*\}/g)).toEqual([
      '[data-sh-surface="page"]) .sh-row__label { font-weight: var(--sh-box-label-weight, inherit); }',
    ]);
    expect(rule(":where([data-sh-plugin]) .sh-row__label")).toMatch(
      /line-height: var\(--sh-lh-md\);/,
    );
  });

  it("sets descriptions at 12/16 in the dimmer gray, 4 px under the label", () => {
    expect(rule(":where([data-sh-plugin]) .sh-row__desc")).toMatch(
      /font-size: var\(--sh-fs-desc\); line-height: var\(--sh-lh-desc\); color: var\(--sh-look-text-dim, var\(--sh-text-dim\)\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-row__text")).toMatch(/gap: var\(--sh-gap-xs\);/);
    expect(rule(":where([data-sh-plugin]) :is(.sh-section__note, .sh-collapsible__note)")).toMatch(
      /font-size: var\(--sh-fs-desc\); line-height: var\(--sh-lh-desc\); color: var\(--sh-ground-text, var\(--sh-look-text-dim, var\(--sh-text-dim\)\)\);/,
    );
  });

  it("grays disabled text and draws links in the accent", () => {
    expect(tokens).toMatch(/--sh-text-disabled: #67707b;/);
    expect(
      rule(':where([data-sh-plugin]) :is(.sh-row, .sh-row__main)[aria-disabled="true"]'),
    ).toMatch(/opacity: 1; color: var\(--sh-text-disabled\);/);
    expect(tokens).toMatch(/--sh-link: var\(--sh-accent\);/);
    expect(rule(":where([data-sh-plugin]) :where(a)")).toMatch(
      /color: var\(--sh-look-link, var\(--sh-link\)\);/,
    );
  });

  it("draws a panel section's title at 70 % white, the other kinds in their own gray", () => {
    expect(tokens).toMatch(/--sh-text-title: rgba\(255, 255, 255, 0\.7\);/);
    expect(tokens).toMatch(/--sh-text-faint: #8b929a;/);
    expect(
      rule(
        ':where([data-sh-plugin][data-sh-surface="qam"]) .sh-section:where(:not([data-sh-variant])) .sh-section__title',
      ),
    ).toMatch(
      /color: var\(--sh-title-color, var\(--sh-section-title-color, var\(--sh-text-title\)\)\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-section__title")).toMatch(/--sh-text-faint/);
  });

  it("gives a panel section the client's room, the own look its own", () => {
    const panel =
      ':where([data-sh-plugin][data-sh-surface="qam"]) .sh-section:where(:not([data-sh-variant]))';
    expect(rule(panel)).toMatch(
      /padding-block: var\(--sh-look-section-room, 0 var\(--sh-section-end\)\);/,
    );
    expect(rule(`${panel} .sh-section__header`)).toMatch(
      /padding-block: var\(--sh-look-section-title-room, 0 var\(--sh-section-under-title\)\);/,
    );
    expect(value(block(OWN_LOOK), "--sh-look-section-room")).toBe("4px");
    expect(value(block(OWN_LOOK), "--sh-look-section-title-room")).toBe("var(--sh-pad-y) 6px");
    expect(rule(":where([data-sh-plugin]) .sh-section")).toMatch(/padding-block: 4px;/);
    expect(rule(":where([data-sh-plugin]) .sh-section__header")).toMatch(
      /padding: var\(--sh-pad-y\) var\(--sh-pad-x\) 6px;/,
    );
  });

  it("turns a focused row's description from the dimmer gray to the light one", () => {
    const row = ":where([data-sh-plugin]) .sh-row";
    expect(tokens).toMatch(/--sh-text: #dcdedf;/);
    expect(rule(`${row}__desc`)).toMatch(/color: var\(--sh-look-text-dim, var\(--sh-text-dim\)\);/);
    expect(
      rule(
        `${row}:is(.sh-focus, .gpfocus, .sh-focus-within, .gpfocuswithin, :focus-within) .sh-row__desc`,
      ),
    ).toMatch(/color: var\(--sh-look-text, var\(--sh-focus-text-dim, var\(--sh-text\)\)\);/);
  });

  it("draws the small title of a section in a client's tab, its lines as the tab's", () => {
    const tab = ':where([data-sh-plugin]) .sh-section[data-sh-variant="tab"]';
    expect(rule(`${tab} .sh-section__header`)).toMatch(
      /flex-wrap: wrap; gap: var\(--sh-tab-title-gap\); padding: var\(--sh-tab-title-pad\); font-size: var\(--sh-tab-title-size\);/,
    );
    expect(rule(`${tab} .sh-section__title`)).toMatch(
      /font-weight: 700; line-height: inherit; letter-spacing: 0\.08em; color: var\(--sh-tab-title-text\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-section__meta")).toMatch(
      /font-weight: 400; white-space: nowrap; color: var\(--sh-tab-title-meta\);/,
    );
    const values: Record<string, string> = {
      "--sh-tab-title-pad": "12px 16px 6px",
      "--sh-tab-title-size": "13px",
      "--sh-tab-title-gap": "2px 8px",
      "--sh-tab-title-text": "rgba(255, 255, 255, 0.8)",
      "--sh-tab-title-meta": "rgba(255, 255, 255, 0.5)",
    };
    for (const name in values) expect(value(tokens, name), name).toBe(values[name]);
  });

  it("draws a page section's subtitle at 16/36, weight 500, in the light gray", () => {
    expect(
      rule(':where([data-sh-plugin]) .sh-section[data-sh-variant="page"] .sh-section__title'),
    ).toMatch(
      /font-weight: 500; line-height: 36px; letter-spacing: 0; text-transform: none; color: var\(--sh-title-color, var\(--sh-look-text, var\(--sh-text\)\)\);/,
    );
  });

  it("draws the client's text field: 10 % white, square, white with black text when focused", () => {
    expect(tokens).toMatch(/--sh-field-bg: rgba\(255, 255, 255, 0\.1\);/);
    expect(rule(":where([data-sh-plugin]) .sh-input")).toMatch(
      /border-radius: var\(--sh-field-radius, 0\); background: var\(--sh-field-look-bg, var\(--sh-field-bg\)\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-input__field")).toMatch(
      /color: var\(--sh-field-text, var\(--sh-look-text-faint, var\(--sh-text-faint\)\)\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-input__field::placeholder")).toMatch(
      /font-style: italic; color: var\(--sh-text-disabled\);/,
    );
    expect(
      rule(
        ":where([data-sh-plugin]) .sh-input:is(.sh-focus, .gpfocus, .sh-focus-within, .gpfocuswithin, :focus-within)",
      ),
    ).toMatch(/background: var\(--sh-focus\);/);
    expect(
      rule(
        ":where([data-sh-plugin]) .sh-search:is(.sh-focus, .gpfocus, .sh-focus-within, .gpfocuswithin, :focus-within)",
      ),
    ).toMatch(/background: var\(--sh-focus\);/);
    expect(base).not.toMatch(
      /:is\(\.sh-focus, \.gpfocus, \.sh-focus-within, \.gpfocuswithin, :focus-within\) \{ box-shadow: 0 0 0 2px/,
    );
  });

  it("caps a centered body in letters, and lets a page's steps keep their labels", () => {
    expect(tokens).toMatch(/--sh-page-body-max: 80em;/);
    expect(rule(':where([data-sh-plugin]) .sh-page__body[data-sh-centered="true"]')).toMatch(
      /max-width: calc\(var\(--sh-page-body-max\) \+ 72px\); margin-inline: auto;/,
    );
    expect(
      rule(':where([data-sh-plugin]) .sh-page__extra > [data-sh-whole="true"] > .sh-steps__step'),
    ).toMatch(/flex: 0 1 auto;/);
  });

  it("keeps the focus band clear of the text of a control in a dialog's title", () => {
    const control = ":where([data-sh-plugin]) .sh-modal__head > :is(.sh-row, .sh-member-row)";
    expect(rule(control)).toMatch(/padding: 0 8px; margin-inline-end: -8px;/);
  });

  it("lines a banner up with the rows of a dialog's body", () => {
    expect(rule(":where([data-sh-plugin]) .sh-modal__body .sh-banner")).toMatch(
      /margin-inline: 0;/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-modal__body > .sh-banner")).toMatch(
      /margin-block: 0;/,
    );
  });

  it("gives a value box the client's filled arrow and width, in the client's look", () => {
    expect(rule(":where([data-sh-plugin]) .sh-pill__caret")).toMatch(
      /fill: var\(--sh-pick-arrow-fill, currentColor\); stroke: var\(--sh-pick-arrow-line, none\);/,
    );
    expect(
      rule(
        ':where([data-sh-plugin][data-sh-surface="qam"]) .sh-row > .sh-row__control:has(> .sh-pill)',
      ),
    ).toMatch(/margin-inline-end: calc\(-1 \* var\(--sh-pick-past, 2px\)\);/);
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
      /background: var\(--sh-pick-bg, var\(--sh-box-bg\)\); color: var\(--sh-box-text\);/,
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
      /background: var\(--sh-look-text-faint, var\(--sh-text-faint\)\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-switch")).toMatch(
      /transition: background var\(--sh-motion-control\), box-shadow var\(--sh-motion-control\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-switch::after")).toMatch(
      /box-shadow: var\(--sh-look-knob-shadow, var\(--sh-knob-shadow\)\); transition: transform var\(--sh-motion-knob\);/,
    );
    expect(base).toMatch(
      /\[data-sh-input="pointer"\]\) \.sh-row:hover \.sh-switch \{ box-shadow: 0 0 0 4px rgba\(255, 255, 255, 0\.3\); \}/,
    );
  });

  it("rings a focused slider knob, leaves room for an icon and narrows a track with marks", () => {
    expect(base).toMatch(
      /\.sh-row__main:is\(\.sh-focus, \.gpfocus, :focus-visible\) \.sh-slider__thumb \{ box-shadow: 0 0 0 3px var\(--sh-look-focus-bg, var\(--sh-focus-bg\)\), var\(--sh-knob-shadow\); \}/,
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
      /min-height: var\(--sh-segment-h\);[^}]*border-radius: var\(--sh-seg-opt-radius, var\(--sh-look-radius-xs, var\(--sh-radius-xs\)\)\);/,
    );
    expect(option).toMatch(
      /background: var\(--sh-seg-opt-bg, var\(--sh-segment-bg\)\); color: var\(--sh-seg-opt-text, var\(--sh-look-text-dim, var\(--sh-text-dim\)\)\); font-size: var\(--sh-fs-segment\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-segmented")).toMatch(
      /gap: var\(--sh-seg-gap, var\(--sh-gap-sm\)\);/,
    );
    expect(tokens).toMatch(/--sh-segment-bg: #2a2e36;/);
    expect(rule(':where([data-sh-plugin]) .sh-segmented__opt[aria-checked="true"]')).toMatch(
      /background: var\(--sh-seg-checked, radial-gradient\(color-mix\(in srgb, var\(--sh-accent\) 73%, transparent\), var\(--sh-accent\)\)\);/,
    );
    const strip = ":where([data-sh-plugin]) :is(.sh-section__header, .sh-collapsible__header)";
    expect(rule(`${strip} .sh-segmented__opt`)).toMatch(
      /border-radius: var\(--sh-seg-opt-radius, calc\(var\(--sh-look-radius-md, var\(--sh-radius-md\)\) - 3px\)\);/,
    );
    expect(rule(`${strip} .sh-segmented__opt[aria-checked="true"]`)).toMatch(
      /background: var\(--sh-look-control-bg, var\(--sh-control-bg\)\);/,
    );
  });

  it("pads a tab with its count 8 px each side, the count gray inside it", () => {
    expect(rule(":where([data-sh-plugin]) :is(.sh-tab, .sh-pill-tab):has(.sh-count)")).toMatch(
      /padding-inline: 8px;/,
    );
    expect(rule(":where([data-sh-plugin]) :is(.sh-tab, .sh-pill-tab) .sh-count")).toMatch(
      /color: var\(--sh-tab-count-text, var\(--sh-look-text-faint, var\(--sh-text-faint\)\)\);/,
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
      /padding-top: var\(--sh-bar-top\); background: var\(--sh-nav-bg\);/,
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
      /border-radius: var\(--sh-look-radius-xs, var\(--sh-radius-xs\)\);/,
    );
  });

  it("draws the warning box as the client's panel, its icon and border in its tone", () => {
    const banner = rule(":where([data-sh-plugin]) .sh-banner");
    expect(banner).toMatch(
      /border: solid var\(--sh-tone\); border-width: var\(--sh-banner-border, 1px\);/,
    );
    expect(banner).toMatch(
      /background: color-mix\(in srgb, var\(--sh-tone\) var\(--sh-banner-tint, 0%\), var\(--sh-banner-ground, var\(--sh-row-panel\)\)\);/,
    );
    expect(banner).not.toMatch(/border-left/);
    expect(rule(":where([data-sh-plugin]) .sh-banner__icon")).toMatch(/color: var\(--sh-tone\);/);
  });

  it("keeps the ok tone the client's green, the color of its check", () => {
    expect(tokens).toMatch(/--sh-ok: #59bf40;/);
    expect(tokens).toMatch(/--sh-check: #59bf40;/);
  });

  it("shows a primary button's own focus, and the accent at 49 % under the pointer", () => {
    expect(base).toMatch(
      /\.sh-btn\[data-sh-variant="primary"\] \{ background: var\(--sh-btn-primary-bg, var\(--sh-look-control-bg, var\(--sh-button-bg, var\(--sh-control-bg\)\)\)\); color: var\(--sh-btn-primary-text, var\(--sh-look-text, var\(--sh-button-text, var\(--sh-text\)\)\)\); \}/,
    );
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
      /font-size: var\(--sh-fs-xl\); line-height: var\(--sh-lh-xl\); font-weight: 700; color: var\(--sh-title-color, var\(--sh-text-strong\)\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-text-heading")).toMatch(/font-weight: 500;/);
    expect(rule(":where([data-sh-plugin]) .sh-text-body")).toMatch(
      /color: var\(--sh-look-text, var\(--sh-text\)\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-text-desc")).toMatch(
      /color: var\(--sh-ground-text, var\(--sh-look-text-dim, var\(--sh-text-dim\)\)\);/,
    );
    expect(rule(":where([data-sh-plugin]) .sh-text-note")).toMatch(
      /color: var\(--sh-ground-text, var\(--sh-look-text-faint, var\(--sh-text-faint\)\)\);/,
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
    const names = ":is(.sh-reorder, .sh-entry-row, .sh-result-row) .sh-row__label";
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

  it("moves no label with focus: no animation under a focus class, and only these motions", () => {
    const focused = Array.from(fullBase.matchAll(/([^{}]+)\{([^{}]*)\}/g)).filter(([, prelude]) =>
      /\.sh-focus|\.gpfocus|:focus/.test(prelude),
    );
    expect(focused.length).toBeGreaterThan(20);
    for (const [, prelude, body] of focused) expect(body, prelude.trim()).not.toMatch(/animation/);
    expect(Array.from(fullBase.matchAll(KEYFRAMES), (m) => m[1]).sort()).toEqual([
      "sh-dim-in",
      "sh-enter",
      "sh-flyout-in",
      "sh-flyout-out",
      "sh-progress-slide",
      "sh-pulse",
      "sh-spin",
    ]);
    // The chart's value leans by its own width, and stands still.
    expect(fullBase.replace(/\.sh-column-chart__value \{ white-space[^}]*/, "")).not.toMatch(
      /prefers-reduced-motion: no-preference|data-sh-long|(translate|transform)[^;}]*cq[wi]/,
    );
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
      /width: var\(--sh-icon\); height: var\(--sh-icon\);[^}]*border-radius: var\(--sh-look-radius-xs, var\(--sh-radius-xs\)\); background: var\(--sh-look-control-bg, var\(--sh-control-bg\)\);/,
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
  // Chromium can take a tab down when many parts that fade in or move sit under rounded clips, so
  // only the pieces below clip with rounded corners, and nothing in them fades in or moves on its own.
  it("clips with rounded corners only pieces whose content never fades in or moves on its own", () => {
    const rounded = Array.from(base.matchAll(/([^{}]+)\{([^{}]*)\}/g))
      .filter(([, , body]) => /overflow:\s*(hidden|clip)\b/.test(body))
      .filter(([, , body]) => /border-radius:\s*(?!0[;\s])/.test(body))
      .map(([, selector]) => selector.trim().replace(/^:where\(\[data-sh-plugin\]\)\s*/, ""));
    expect(rounded.sort()).toEqual(
      [
        ".sh-bar-list__track",
        ".sh-group-tile",
        ".sh-launch",
        ".sh-meter__bar",
        ".sh-new-badge",
        ".sh-tile",
      ].sort(),
    );
    const scrolling = Array.from(base.matchAll(/([^{}]+)\{([^{}]*)\}/g))
      .filter(([, , body]) => /overflow(-[xy])?:\s*(auto|scroll)\b/.test(body))
      .filter(([, , body]) => /border-radius:\s*(?!0[;\s])/.test(body));
    // Square in the client's look, and in the library's own it scrolls only in a low place.
    expect(scrolling.map(([, selector]) => selector.trim())).toEqual([
      ':where([data-sh-plugin]) .sh-modal[data-sh-size="expanded"]',
    ]);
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

// A token's value in one context: the root's tokens, one density, one look and, when given, a
// theme's corner.
function tokenContext(density: "native" | "compact", look: "client" | "own", corner?: string) {
  const declared = (css: string) =>
    new Map(Array.from(css.matchAll(/(--sh-[a-z0-9-]+):\s*([^;]+);/g), (m) => [m[1], m[2].trim()]));
  const ctx = new Map([
    ...declared(block(":where(:root)")),
    ...declared(block(density === "native" ? NATIVE : COMPACT)),
    ...(look === "own" ? declared(block(OWN_LOOK)) : []),
  ]);
  if (corner !== undefined) ctx.set("--sh-corner", corner);
  return ctx;
}

// Substitutes every var() the way a browser does: the token's value, else its fallback.
function substitute(expr: string, ctx: Map<string, string>): string {
  const at = expr.indexOf("var(");
  if (at < 0) return expr;
  let depth = 0;
  let comma = -1;
  let end = at + 4;
  for (; end < expr.length; end++) {
    const c = expr[end];
    if (c === "(") depth++;
    else if (c === ")" && depth-- === 0) break;
    else if (c === "," && depth === 0 && comma < 0) comma = end;
  }
  const name = expr.slice(at + 4, comma < 0 ? end : comma).trim();
  const fallback = comma < 0 ? "" : expr.slice(comma + 1, end).trim();
  const known = ctx.get(name);
  const value = known === undefined ? fallback : substitute(known, ctx);
  return substitute(expr.slice(0, at) + value + expr.slice(end + 1), ctx);
}

// A length in px as border-radius and padding take it: calc() of a difference clamped at 0.
function px(expr: string): number {
  const text = expr.trim();
  const calc = /^calc\((-?[\d.]+)(?:px)? - (-?[\d.]+)(?:px)?\)$/.exec(text);
  if (calc) return Math.max(0, Number(calc[1]) - Number(calc[2]));
  const plain = /^(-?[\d.]+)(?:px)?$/.exec(text);
  if (!plain) throw new Error(`not a length: ${text}`);
  return Number(plain[1]);
}

const declaration = (css: string, name: string) => {
  const found = value(css, name);
  if (found === undefined) throw new Error(`no ${name} in ${css.slice(0, 60)}`);
  return found;
};

describe("Theming: a lent row's box", () => {
  const panel = ":where([data-sh-plugin])";
  const page = ':where([data-sh-plugin][data-sh-surface="page"])';
  // The client's own rows in a Quick Access panel keep this much on each side of their text; its
  // row lent to a plugin has no padding there, so its box is where that text goes.
  const CLIENT_PANEL_INSET = 16;

  // The room a toggle row's frame keeps at its end, from the frame's own rule.
  const switchRoom = () => declaration(rule(`${panel} .sh-member-row--switch`), "--sh-member-room");

  // A frame's padding and the margin its member takes, in px, at an indent level; `toggle` for a
  // toggle row's frame.
  const sides = (surface: string, level: number, toggle = false) => {
    const ctx = tokenContext("native", "client");
    ctx.set("--sh-indent", String(level));
    if (toggle) ctx.set("--sh-member-room", switchRoom());
    const frame = rule(`${surface} .sh-member-row`);
    const member = base.includes(`${surface} .sh-member-row > * {`)
      ? declaration(rule(`${surface} .sh-member-row > *`), "margin-inline")
      : "0px";
    return {
      start: length(declaration(frame, "padding-inline-start"), ctx),
      end: length(declaration(frame, "padding-inline-end"), ctx),
      reach: length(member, ctx),
    };
  };
  // The member's own box, its edges from the frame's start, in a frame `width` wide.
  const memberBox = (surface: string, level: number, width: number, toggle = false) => {
    const s = sides(surface, level, toggle);
    return [s.start + s.reach, width - s.end - s.reach];
  };

  it("takes the library row's room on a page and the client's row paints all of it", () => {
    const ctx = tokenContext("native", "client");
    const row = rule(`${page} .sh-row`);
    for (const level of [0, 1, 2]) {
      ctx.set("--sh-indent", String(level));
      const own = length(declaration(row, "padding-inline-start"), ctx);
      const { start, end } = sides(page, level);
      expect(start + end, `level ${level}`).toBe(own + length(declaration(row, "padding"), ctx));
    }
    expect(memberBox(page, 0, 409)).toEqual([0, 409]);
    expect(memberBox(page, 1, 409)).toEqual([20, 409]);
    expect(memberBox(page, 0, 409, true)).toEqual([0, 409]);
  });

  it("insets a panel row's text as the client's own rows, on both ends", () => {
    expect(memberBox(panel, 0, 300)).toEqual([CLIENT_PANEL_INSET, 300 - CLIENT_PANEL_INSET]);
    expect(memberBox(panel, 2, 300)).toEqual([CLIENT_PANEL_INSET + 40, 300 - CLIENT_PANEL_INSET]);
    expect(base).not.toContain(`${panel} .sh-member-row > * {`);
  });

  it("gives a panel toggle row 4 px more at its end, where its switch keeps its own room", () => {
    expect(switchRoom()).toBe("4px");
    expect(memberBox(panel, 0, 300, true)).toEqual([CLIENT_PANEL_INSET, 288]);
    expect(memberBox(panel, 1, 300, true)).toEqual([CLIENT_PANEL_INSET + 20, 288]);
  });
});

describe("Theming: a focused lent toggle row", () => {
  // The client's toggle row in its own panels reaches over their side inset by this property; the
  // panel a plugin draws in leaves it at 0.
  const CLIENT_INSET = "--field-negative-horizontal-margin";
  // Focused, the client's knob is 22 px wide with a 2 px edge, and reaches 2 px past its track
  // above and below; its toggle keeps 4 px of its own at the end.
  const KNOB = 22;
  const EDGE = 2;
  const SWITCH_END = 4;

  // A toggle row lent on `surface`, as the frame wraps it: field, toggle, knob.
  const lent = (surface: string, level = 0) => {
    document.body.innerHTML = `<div data-sh-plugin="p" data-sh-surface="${surface}">
      <div class="sh-member-row sh-member-row--switch" data-sh-indent="${level}">
        <div class="field"><div class="toggle"><div class="knob"></div></div></div>
      </div>
      <div class="sh-row"><span class="sh-switch"></span></div>
    </div>`;
    return (part: string) => document.querySelector(`.${part}`);
  };

  it.each(["qam", "page"])("keeps the knob a circle on a %s", (surface) => {
    const part = lent(surface);
    const width = cascaded(part("knob"), "box-sizing") === "content-box" ? KNOB + 2 * EDGE : KNOB;
    expect(width).toBe(KNOB + 2 * EDGE);
    expect(cascaded(part("sh-switch"), "box-sizing")).toBe("border-box");
  });

  // The field's box, where the client paints its focus, its text and its switch's end, in px from
  // the frame's start in a panel 300 px wide.
  const panelRow = (level: number) => {
    const frame = lent("qam", level)("sh-member-row");
    const ctx = tokenContext("native", "client");
    for (const name of ["--sh-indent", "--sh-member-room"])
      ctx.set(name, cascaded(frame, name, true) ?? "0px");
    const size = (name: string, inherits = false) =>
      length(cascaded(frame, name, inherits) ?? "0px", ctx);
    const reach = size(CLIENT_INSET, true);
    const start = size("padding-inline-start");
    const end = 300 - size("padding-inline-end");
    const clip = cascaded(frame, "overflow-x") === "clip";
    const box = [start - reach, end + reach].map((at) =>
      clip ? Math.min(Math.max(at, 0), 300) : at,
    );
    return { box, text: start, switchEnd: end - SWITCH_END };
  };

  it("paints its focus from one side of the panel to the other, text and switch in place", () => {
    for (const level of [0, 1, 2]) {
      expect(panelRow(level), `level ${level}`).toEqual({
        box: [0, 300],
        text: 16 + 20 * level,
        switchEnd: 284,
      });
    }
  });

  it("leaves a page's toggle row to its own box", () => {
    const frame = lent("page")("sh-member-row");
    expect(cascaded(frame, CLIENT_INSET, true)).toBeUndefined();
    expect(cascaded(frame, "overflow-x")).toBeUndefined();
  });
});

// Each declaration of `name` in the library's rules, once per selector, in their order.
const declarationsOf = (name: string) =>
  Array.from(base.matchAll(/([^{}]+)\{([^{}]*)\}/g)).flatMap(([, selectors, body]) => {
    const found = value(body, name);
    return found === undefined
      ? []
      : splitTopLevel(selectors.trim()).map((selector) => ({ selector, found }));
  });

const matching = (el: Element, selector: string) => {
  try {
    return !selector.includes("::") && el.matches(selector);
  } catch {
    return false;
  }
};

// The value `name` takes on `el` from the library's rules alone: the most specific matching
// declaration, the later one on a tie, else the parent's when it says `inherit` or the property
// inherits.
function cascaded(el: Element | null, name: string, inherits = false): string | undefined {
  if (!el) return undefined;
  type Found = { selector: string; found: string };
  const winner = declarationsOf(name)
    .filter(({ selector }) => matching(el, selector))
    .reduce<Found | undefined>(
      (best, next) =>
        best && larger(specificity(best.selector), specificity(next.selector)) ? best : next,
      undefined,
    );
  const fromParent = winner ? winner.found === "inherit" : inherits;
  return fromParent ? cascaded(el.parentElement, name, inherits) : winner?.found;
}

// A length in px from a calc() of sums and differences of products, as the frame rules write them.
function length(expr: string, ctx: Map<string, string>): number {
  const terms = substitute(expr, ctx)
    .replace(/calc\(|\)|px/g, "")
    .replace(/ - /g, " + -")
    .split(" + ");
  return terms.reduce((sum, term) => sum + term.split("*").reduce((n, f) => n * Number(f), 1), 0);
}

describe("Theming: highlights follow the corner around them", () => {
  const strip = ":where([data-sh-plugin]) :is(.sh-section__header, .sh-collapsible__header)";
  // Each highlight with the fill it sits in: the fill's rule, the highlight's rule.
  const INSIDE = [
    [":where([data-sh-plugin]) .sh-segmented", ":where([data-sh-plugin]) .sh-segmented__opt"],
    [`${strip} .sh-segmented`, `${strip} .sh-segmented__opt`],
    [":where([data-sh-plugin]) .sh-choice-list", ":where([data-sh-plugin]) .sh-choice"],
  ] as const;
  // The client draws these as pills; the library's own look keeps them inside its corners.
  // The client draws a page's tabs as pills; the strip in a section's header is the library's.
  const PILLS = [":where([data-sh-plugin]) :is(.sh-tab, .sh-pill-tab)"];
  // Highlights with no fill around them: the dropdown box and, in the own look, tabs in a strip.
  const BARE = [
    ":where([data-sh-plugin]) :is(.sh-tab, .sh-pill-tab)",
    ":where([data-sh-plugin]) .sh-pill",
  ];
  const CONTEXTS = (["native", "compact"] as const).flatMap((density) =>
    (["client", "own"] as const).flatMap((look) =>
      [undefined, "0px", "12px"].map((corner) => ({ density, look, corner })),
    ),
  );
  const radiusOf = (css: string, ctx: Map<string, string>) =>
    px(substitute(value(css, "border-radius") ?? "0", ctx));
  const fillOf = (css: string, ctx: Map<string, string>) =>
    substitute(value(css, "background") ?? "transparent", ctx);

  it.each(CONTEXTS)(
    "keeps every highlight inside its fill: $density, $look, corner $corner",
    (c) => {
      const ctx = tokenContext(c.density, c.look, c.corner);
      const small = px(substitute("var(--sh-look-radius-xs, var(--sh-radius-xs))", ctx));
      for (const [outer, inner] of INSIDE) {
        if (c.look === "client" && PILLS.includes(inner)) continue;
        const fill = rule(outer);
        const highlight = radiusOf(rule(inner), ctx);
        if (fillOf(fill, ctx) === "transparent") {
          expect(highlight, inner).toBeLessThanOrEqual(small);
          continue;
        }
        const inset = px(substitute((value(fill, "padding") ?? "0").split(" ")[0]!, ctx));
        expect(highlight, inner).toBeLessThanOrEqual(Math.max(0, radiusOf(fill, ctx) - inset));
      }
      for (const bare of BARE) {
        if (c.look === "client" && PILLS.includes(bare)) continue;
        expect(radiusOf(rule(bare), ctx), bare).toBeLessThanOrEqual(small);
      }
    },
  );

  it("rounds an option as its track less the inset, and square in a square track", () => {
    const own = tokenContext("native", "own");
    const header = (ctx: Map<string, string>) => radiusOf(rule(`${strip} .sh-segmented__opt`), ctx);
    expect(header(own)).toBe(5);
    expect(radiusOf(rule(":where([data-sh-plugin]) .sh-segmented__opt"), own)).toBe(5);
    expect(header(tokenContext("native", "client", "0px"))).toBe(0);
    expect(
      radiusOf(
        rule(":where([data-sh-plugin]) .sh-segmented__opt"),
        tokenContext("native", "own", "0px"),
      ),
    ).toBe(0);
  });

  it("draws the client's pills in its look, and square where a theme's corner is", () => {
    for (const density of ["native", "compact"] as const) {
      const client = tokenContext(density, "client");
      for (const pill of PILLS) expect(radiusOf(rule(pill), client), pill).toBe(999);
      const square = tokenContext(density, "client", "0px");
      for (const pill of PILLS) expect(radiusOf(rule(pill), square), pill).toBe(0);
      const own = tokenContext(density, "own");
      for (const pill of PILLS) expect(radiusOf(rule(pill), own), pill).toBeLessThan(999);
    }
    expect(radiusOf(rule(BARE[1]), tokenContext("native", "client"))).toBeLessThan(999);
  });

  it("rounds its own pieces no more than the client's buttons, unless a theme's corner or the own look does", () => {
    const pieces = [
      `${strip} .sh-segmented`,
      ":where([data-sh-plugin]) .sh-chip",
      ":where([data-sh-plugin]) .sh-overlay-card",
      ":where([data-sh-plugin]) .sh-item-card",
      ":where([data-sh-plugin]) .sh-modal",
      ":where([data-sh-plugin]) .sh-collapsible--box",
    ];
    for (const density of ["native", "compact"] as const) {
      const client = tokenContext(density, "client");
      const themed = tokenContext(density, "client", "12px");
      const own = tokenContext(density, "own");
      for (const piece of pieces) {
        expect(radiusOf(rule(piece), client), piece).toBe(2);
        expect(radiusOf(rule(piece), themed), piece).toBeGreaterThan(2);
        expect(radiusOf(rule(piece), own), piece).toBeGreaterThan(2);
      }
    }
  });

  it("draws a pill in the own look only where a theme sets the piece's radius token to it", () => {
    const themed = tokenContext("native", "own");
    themed.set("--sh-seg-opt-radius", "var(--sh-radius-pill)");
    themed.set("--sh-tab-radius", "var(--sh-radius-pill)");
    themed.set("--sh-pick-radius", "var(--sh-radius-pill)");
    expect(radiusOf(rule(`${strip} .sh-segmented__opt`), themed)).toBe(999);
    expect(radiusOf(rule(BARE[0]), themed)).toBe(999);
    expect(radiusOf(rule(BARE[1]), themed)).toBe(999);
    expect(declaration(tokens, "--sh-radius-pill")).toBe("999px");
  });
});
