import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { cssModulesPlugin } from "./scripts/css-modules.mjs";
import { STYLES_DEFINE } from "./scripts/version.mjs";

// React 18 stays a supported peer, so every test runs on it too, from its own small package.
const react18 = (name: string) =>
  fileURLToPath(new URL(`./tests/react-18/node_modules/${name}`, import.meta.url));

// The gallery imports the package by its name, as a plugin does; tests read the sources.
const source = (path: string) => fileURLToPath(new URL(`./src/${path}`, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@shelveslabs\/ui$/, replacement: source("index.ts") },
      { find: /^@shelveslabs\/ui\/(.*)$/, replacement: `${source("")}$1/index.ts` },
    ],
  },
  // `sh-css:<name>` imports (the css-text entry) load the unminified file text in tests.
  plugins: [cssModulesPlugin(false)],
  // The default id of the stylesheet insertion: the version and a hash of the rules.
  define: STYLES_DEFINE,
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/prepare.ts"],
    projects: [
      { extends: true, test: { name: "react 19" } },
      {
        extends: true,
        test: { name: "react 18" },
        resolve: {
          alias: [
            { find: /^react-dom(\/.*)?$/, replacement: `${react18("react-dom")}$1` },
            { find: /^react(\/.*)?$/, replacement: `${react18("react")}$1` },
          ],
        },
      },
    ],
  },
});
