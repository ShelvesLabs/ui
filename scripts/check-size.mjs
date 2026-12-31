// Run after the build: the React entries and both stylesheets stay within their limits, minified
// and gzipped, nothing imports a DOM renderer, and every built script opens with the licence banner.
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { build, transform } from "esbuild";
import { BANNER } from "./banner.mjs";

const KB = 1024;
const LIMIT = 25 * KB;
// The client entry has a smaller budget, and its release notes view, which carries the notes
// reader, a budget of its own when it is all a bundle takes from the library. The charts, the
// items, the game pieces, the people and conversation pieces, the QR code, the pickers, the code pieces, the slides,
// the inputs, the table, the gallery, the disclosure pieces, the overlays, the scrolling text, the
// card layer, the ornaments and the file picker go only into the few plugins that draw them, the composed port
// into those without a host, and the React stand-in into every plugin that aliases it, so they
// stay small.
const ENTRY_LIMITS = {
  index: 36 * KB,
  client: 20 * KB,
  charts: 8 * KB,
  items: 5.5 * KB,
  game: 3.75 * KB,
  people: 5.75 * KB,
  conversations: 10 * KB,
  "qr-code": 4 * KB,
  pickers: 14.75 * KB,
  code: 6.25 * KB,
  slides: 3.75 * KB,
  inputs: 9 * KB,
  table: 4.25 * KB,
  gallery: 5 * KB,
  disclosure: 5 * KB,
  overlays: 6.25 * KB,
  "scrolling-text": 1.5 * KB,
  "card-layer": 10.75 * KB,
  ornaments: 2 * KB,
  "file-picker": 10 * KB,
  "host-ui": 1 * KB,
  "host-react": 2.5 * KB,
};
const NOTES_LIMIT = 5.5 * KB;
const root = new URL("../", import.meta.url);
const problems = [];

const gzipSize = (text) => gzipSync(text).length;
const kb = (bytes) => `${(bytes / KB).toFixed(1)} KB`;

function report(name, bytes, limit = LIMIT) {
  console.log(`${name}: ${kb(bytes)} of ${kb(limit)}`);
  if (bytes > limit) problems.push(`${name} is ${kb(bytes)}, over the ${kb(limit)} limit`);
}

// What a bundler makes of an entry, or of a few of its exports, with React left out.
async function bundled(entry, names) {
  const from = `./dist/${entry}.js`;
  const { outputFiles, metafile } = await build({
    stdin: {
      contents: names
        ? `export { ${names.join(", ")} } from "${from}";`
        : `export * from "${from}";`,
      resolveDir: root.pathname,
    },
    bundle: true,
    minify: true,
    write: false,
    metafile: true,
    format: "esm",
    platform: "neutral",
    external: ["react", "react/*"],
    legalComments: "none",
  });
  for (const { path } of Object.values(metafile.outputs).flatMap((out) => out.imports)) {
    if (/^react-dom(\/|$)/.test(path)) problems.push(`dist/${entry}.js imports ${path}`);
  }
  return gzipSize(outputFiles[0].contents);
}

for (const [entry, limit] of Object.entries(ENTRY_LIMITS))
  report(`dist/${entry}.js`, await bundled(entry), limit);
report("release notes view", await bundled("client", ["ShReleaseNotes"]), NOTES_LIMIT);

// Every piece's rules live in the one stylesheet, so it has a little more room than the tokens.
const CSS_LIMITS = { "tokens.css": LIMIT, "base.css": 26 * KB };
for (const [file, limit] of Object.entries(CSS_LIMITS)) {
  const source = readFileSync(new URL(`css/${file}`, root), "utf8");
  const { code } = await transform(source, { loader: "css", minify: true });
  report(`css/${file}`, gzipSize(code), limit);
}

const banner = BANNER.split("\n", 1)[0];
for (const file of readdirSync(new URL("dist/", root)).filter((name) => /\.c?js$/.test(name))) {
  const first = readFileSync(new URL(`dist/${file}`, root), "utf8").split("\n", 1)[0];
  if (first !== banner) problems.push(`dist/${file} does not start with the licence banner`);
}

if (problems.length) {
  console.error(problems.map((problem) => `check-size: ${problem}`).join("\n"));
  process.exit(1);
}
