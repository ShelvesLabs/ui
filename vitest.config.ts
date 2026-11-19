import { defineConfig } from "vitest/config";
import { cssModulesPlugin } from "./scripts/css-modules.mjs";
import { VERSION_DEFINE } from "./scripts/version.mjs";

export default defineConfig({
  // `sh-css:<name>` imports (the css-text entry) load the unminified file text in tests.
  plugins: [cssModulesPlugin(false)],
  // The package version, for the default id of the stylesheet insertion.
  define: VERSION_DEFINE,
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
  },
});
