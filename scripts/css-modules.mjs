// Shared by tsdown and vitest: `sh-css:<name>` resolves to the text of css/<name>.css.
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const CSS_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "../css");
export const PREFIX = "sh-css:";

export function cssPath(specifier) {
  const name = specifier.slice(PREFIX.length);
  if (!/^[a-z-]+$/.test(name)) throw new Error(`bad css module name: ${name}`);
  return resolve(CSS_DIR, `${name}.css`);
}

export async function cssText(specifier, minify) {
  const source = await readFile(cssPath(specifier), "utf8");
  if (!minify) return source;
  const { transform } = await import("esbuild");
  return (await transform(source, { loader: "css", minify: true })).code.trim();
}

// Rolldown/Vite plugin: tsdown inlines the minified text, vitest the raw file text.
export function cssModulesPlugin(minify) {
  return {
    name: "sh-css",
    resolveId(id) {
      return id.startsWith(PREFIX) ? `\0${id}` : null;
    },
    async load(id) {
      if (!id.startsWith(`\0${PREFIX}`)) return null;
      return `export default ${JSON.stringify(await cssText(id.slice(1), minify))};`;
    },
  };
}
