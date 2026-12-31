import { defineConfig } from "tsdown";
import { BANNER } from "./scripts/banner.mjs";
import { cssModulesPlugin } from "./scripts/css-modules.mjs";
import { STYLES_DEFINE } from "./scripts/version.mjs";

// The React entries share their modules as common chunks, so they share one context. React stays
// external: the host provides Steam's.
export default defineConfig({
  entry: {
    index: "src/index.ts",
    client: "src/client/index.ts",
    charts: "src/charts/index.ts",
    items: "src/items/index.ts",
    game: "src/game/index.ts",
    people: "src/people/index.ts",
    conversations: "src/conversations/index.ts",
    "qr-code": "src/qr-code/index.ts",
    pickers: "src/pickers/index.ts",
    code: "src/code/index.ts",
    slides: "src/slides/index.ts",
    inputs: "src/inputs/index.ts",
    table: "src/table/index.ts",
    gallery: "src/gallery/index.ts",
    disclosure: "src/disclosure/index.ts",
    overlays: "src/overlays/index.ts",
    "scrolling-text": "src/scrolling-text/index.ts",
    "card-layer": "src/card-layer/index.ts",
    ornaments: "src/ornaments/index.ts",
    "file-picker": "src/file-picker/index.ts",
    "host-ui": "src/host-ui/index.ts",
    "host-react": "src/host-react/index.ts",
    "host-react/jsx-runtime": "src/host-react/jsx-runtime.ts",
    vanilla: "src/vanilla/index.ts",
    "css-text": "src/css-text/index.ts",
  },
  format: ["esm", "cjs"],
  platform: "neutral",
  target: "es2020",
  // Declarations through the TypeScript 6 API (the `typescript` alias); TS 7 only typechecks.
  dts: { generator: "tsc" },
  sourcemap: false,
  clean: true,
  treeshake: true,
  minify: false,
  // `.js` / `.cjs` and `.d.ts` / `.d.cts`, as the exports map expects.
  fixedExtension: false,
  deps: { neverBundle: ["react", "react/jsx-runtime"] },
  // `sh-css:<name>` imports become minified CSS strings (the `./css-text` entry).
  plugins: [cssModulesPlugin(true)],
  // The default id of the stylesheet insertion: the version and a hash of the rules.
  define: STYLES_DEFINE,
  // Plugins that bundle the library keep its MIT notice and the icon credits.
  banner: { js: BANNER },
  // Same comment policy as esbuild: keep legal and annotation comments, drop JSDoc from JS.
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
});
