// The package version, written into the built code as `__SH_UI_VERSION__` (the default id of the
// stylesheet insertion carries it). tsdown, Vitest and the size check define it from here.
import { readFileSync } from "node:fs";

export const VERSION = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
).version;

export const VERSION_DEFINE = { __SH_UI_VERSION__: JSON.stringify(VERSION) };
