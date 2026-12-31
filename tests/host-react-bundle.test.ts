// @vitest-environment node
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import * as React from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, onTestFinished } from "vitest";

const source = (path: string) => fileURLToPath(new URL(`../src/${path}`, import.meta.url));

// A plugin as an author writes it: React imported as usual, the panel drawn with the library.
const PLUGIN = `
import { useState } from "react";
import { bindHostReact } from "@shelveslabs/ui/host-react";
import { ShProvider, ShToggleRow } from "@shelveslabs/ui";

const NOTE = <em>built early</em>;

function Panel() {
  const [on] = useState(true);
  return (
    <ShProvider pluginId="org.example.alpha">
      <ShToggleRow label="Enable" checked={on} onChange={() => {}} />
      {NOTE}
    </ShProvider>
  );
}

export function boot(host) {
  bindHostReact(host.React);
  return <Panel />;
}
`;

// The same plugin outside a host: one ES module that finds the client's React when it starts,
// and binds it again from a second part that starts on its own.
const MODULE = `
import { createContext, useContext } from "react";
import { bindHostReact } from "@shelveslabs/ui/host-react";
import { ShProvider, ShToggleRow } from "@shelveslabs/ui";

const Place = createContext("none");

function Panel() {
  return (
    <ShProvider pluginId="org.example.beta">
      <ShToggleRow label={useContext(Place)} checked onChange={() => {}} />
    </ShProvider>
  );
}

export function start(findReact) {
  bindHostReact(findReact());
  return <Place.Provider value="Quick Access"><Panel /></Place.Provider>;
}

export function startHome(findReact) {
  bindHostReact(findReact());
  return <Place.Provider value="Home"><Panel /></Place.Provider>;
}
`;

const bundle = (contents: string, format: "iife" | "esm") =>
  build({
    stdin: { contents, loader: "tsx", resolveDir: source("") },
    bundle: true,
    write: false,
    metafile: true,
    format,
    globalName: format === "iife" ? "plugin" : undefined,
    jsx: "automatic",
    define: { __SH_UI_STYLES_ID__: '"sh-ui@0.0.0"' },
    alias: {
      react: source("host-react/index.ts"),
      "react/jsx-runtime": source("host-react/jsx-runtime.ts"),
      "@shelveslabs/ui/host-react": source("host-react/index.ts"),
      "@shelveslabs/ui": source("index.ts"),
    },
  });

const reactInputs = (inputs: Record<string, unknown>) =>
  Object.keys(inputs).filter((path) => /node_modules\/(react|react-dom)\//.test(path));

it("draws a plugin bundled with React aliased to the stand-in", async () => {
  const { outputFiles } = await bundle(PLUGIN, "iife");
  // The bundle is evaluated before any React exists for it, as a host evaluates a plugin.
  const plugin = new Function(`${outputFiles[0].text}; return plugin;`)() as {
    boot(host: { React: unknown }): ReactElement;
  };
  const markup = renderToStaticMarkup(plugin.boot({ React }));
  expect(markup).toContain('data-sh-plugin="org.example.alpha"');
  expect(markup).toContain("Enable");
  expect(markup).toContain("<em>built early</em>");
});

it("draws an ES module outside a host from the React it finds, with no React of its own", async () => {
  const { outputFiles, metafile } = await bundle(MODULE, "esm");
  expect(reactInputs(metafile.inputs)).toEqual([]);
  const text = outputFiles[0].text;
  const plugin = (await import(
    /* @vite-ignore */ `data:text/javascript;base64,${Buffer.from(text).toString("base64")}`
  )) as {
    start(find: () => unknown): ReactElement;
    startHome(find: () => unknown): ReactElement;
  };
  const find = () => React;
  const panel = renderToStaticMarkup(plugin.start(find));
  const home = renderToStaticMarkup(plugin.startHome(find));
  expect(panel).toContain('data-sh-plugin="org.example.beta"');
  expect(panel).toContain("Quick Access");
  expect(home).toContain("Home");
});

it("leaves React out of a bundle that takes only a function without it", async () => {
  // The entry in one file first, as the package ships it.
  const folder = mkdtempSync(join(tmpdir(), "sh-ui-"));
  onTestFinished(() => rmSync(folder, { recursive: true }));
  const shared = { bundle: true, format: "esm" as const, external: ["react", "react/*"] };
  await build({
    ...shared,
    entryPoints: [source("card-layer/index.ts")],
    outfile: join(folder, "entry.js"),
  });
  const { outputFiles } = await build({
    ...shared,
    stdin: { contents: 'export { createShLayerEntry } from "./entry.js";', resolveDir: folder },
    write: false,
  });
  // An import left with no use goes with the bundler's own rules for React.
  const code = outputFiles[0].text.replace(/^import .*$/gm, "");
  expect(code).toContain("createShLayerEntry");
  expect(code).not.toMatch(/createContext|jsx/);
});
