// The default id of the stylesheet insertion, written into the built code as `__SH_UI_STYLES_ID__`:
// the package version and a short hash of the rules' text, so two builds of one version with
// other rules never take each other's element. tsdown and Vitest define it from here.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(resolve(root, file), "utf8");

export const stylesId = (version, rules) =>
  `sh-ui@${version}+${createHash("sha256").update(rules).digest("hex").slice(0, 8)}`;

export const STYLES_ID = stylesId(
  JSON.parse(read("package.json")).version,
  read("css/tokens.css") + read("css/base.css"),
);

export const STYLES_DEFINE = { __SH_UI_STYLES_ID__: JSON.stringify(STYLES_ID) };
