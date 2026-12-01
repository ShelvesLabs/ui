// @vitest-environment node
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import * as React from "react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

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

it("draws a plugin bundled with React aliased to the stand-in", async () => {
  const { outputFiles } = await build({
    stdin: { contents: PLUGIN, loader: "tsx", resolveDir: source("") },
    bundle: true,
    write: false,
    format: "iife",
    globalName: "plugin",
    jsx: "automatic",
    define: { __SH_UI_VERSION__: '"0.0.0"' },
    alias: {
      react: source("host-react/index.ts"),
      "react/jsx-runtime": source("host-react/jsx-runtime.ts"),
      "@shelveslabs/ui/host-react": source("host-react/index.ts"),
      "@shelveslabs/ui": source("index.ts"),
    },
  });
  // The bundle is evaluated before any React exists for it, as a host evaluates a plugin.
  const plugin = new Function(`${outputFiles[0].text}; return plugin;`)() as {
    boot(host: { React: unknown }): ReactElement;
  };
  const markup = renderToStaticMarkup(plugin.boot({ React }));
  expect(markup).toContain('data-sh-plugin="org.example.alpha"');
  expect(markup).toContain("Enable");
  expect(markup).toContain("<em>built early</em>");
});
