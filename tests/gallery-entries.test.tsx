import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { FAMILIES } from "../gallery";
import type { GalleryEntry } from "../gallery";
import { render, withProvider } from "./helpers";

const exportsMap: Record<string, unknown> = JSON.parse(
  readFileSync(resolve(__dirname, "../package.json"), "utf8"),
).exports;

// The package's entries that export values, and the source behind each.
const ENTRIES = Object.keys(exportsMap).filter((entry) => !/\.(css|json)$/.test(entry));
const SOURCES: Record<string, () => Promise<object>> = {
  ".": () => import("../src"),
  "./client": () => import("../src/client"),
  "./charts": () => import("../src/charts"),
  "./items": () => import("../src/items"),
  "./game": () => import("../src/game"),
  "./people": () => import("../src/people"),
  "./conversations": () => import("../src/conversations"),
  "./qr-code": () => import("../src/qr-code"),
  "./pickers": () => import("../src/pickers"),
  "./code": () => import("../src/code"),
  "./slides": () => import("../src/slides"),
  "./inputs": () => import("../src/inputs"),
  "./table": () => import("../src/table"),
  "./gallery": () => import("../src/gallery"),
  "./disclosure": () => import("../src/disclosure"),
  "./overlays": () => import("../src/overlays"),
  "./scrolling-text": () => import("../src/scrolling-text"),
  "./card-layer": () => import("../src/card-layer"),
  "./ornaments": () => import("../src/ornaments"),
  "./file-picker": () => import("../src/file-picker"),
  "./host-ui": () => import("../src/host-ui"),
  "./host-react": () => import("../src/host-react"),
  "./host-react/jsx-runtime": () => import("../src/host-react/jsx-runtime"),
  "./vanilla": () => import("../src/vanilla"),
  "./css-text": () => import("../src/css-text"),
};

// The React stand-ins forward React's own names, which the gallery leaves to React's documents;
// React 18 lacks a few of the ones they forward for React 19.
const REACT_NAMES = new Set([
  ...Object.keys(React),
  ...["use", "useActionState", "useOptimistic", "createPortal", "default", "jsx", "jsxs"],
]);

const entries = FAMILIES.flatMap((family) => family.entries);
const namesOf = (e: GalleryEntry) => [
  e.name,
  ...(e.with ?? []),
  ...(e.parts ?? []).map((p) => p.name),
];
const covered = new Set(entries.flatMap(namesOf));

async function publicNames(entry: string): Promise<string[]> {
  const load = SOURCES[entry];
  if (!load) throw new Error(`no source for ${entry}`);
  const names = Object.keys(await load());
  return entry.startsWith("./host-react") ? names.filter((n) => !REACT_NAMES.has(n)) : names;
}

function texts(e: GalleryEntry): string[] {
  const states = e.panels.flatMap((panel) => panel.states.map((state) => state.label));
  const examples = e.examples.flatMap((example) => [example.title, example.code]);
  return [e.summary, e.client ?? "", ...states, ...examples];
}

describe("Gallery", () => {
  it("has an entry, or a place in one, for every public value", async () => {
    expect(Object.keys(SOURCES).sort()).toEqual([...ENTRIES].sort());
    const named = await Promise.all(
      ENTRIES.map(async (entry) => (await publicNames(entry)).map((name) => `${entry} ${name}`)),
    );
    const missing = named.flat().filter((line) => !covered.has(line.split(" ")[1] ?? ""));
    expect(missing).toEqual([]);
  });

  it("shows each name of an entry in a use to copy", () => {
    const unused = entries.flatMap((e) =>
      namesOf(e).filter((name) => !e.examples.some((example) => example.code.includes(name))),
    );
    expect(unused).toEqual([]);
  });

  it("is written out, with no placeholder left", () => {
    const open = entries.filter((e) => texts(e).some((text) => text.includes("TODO")));
    expect(open.map((e) => e.name)).toEqual([]);
  });

  it("names each family and each entry once", () => {
    const ids = FAMILIES.map((family) => family.id);
    expect(new Set(ids).size).toBe(ids.length);
    const names = entries.map((e) => e.name);
    expect(names.filter((name, at) => names.indexOf(name) !== at)).toEqual([]);
  });

  it("draws every state", () => {
    // The error guard's state throws on purpose, and React reports what the guard caught.
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const states = entries.flatMap((e) => e.panels.flatMap((panel) => panel.states));
    for (const state of states) {
      const { container } = render(withProvider(<>{state.render()}</>));
      expect(container.firstElementChild).not.toBeNull();
    }
  });
});
