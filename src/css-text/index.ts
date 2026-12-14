import tokens from "sh-css:tokens";
import base from "sh-css:base";

/* The library CSS as strings, for callers that cannot import .css files (the hub
 * runtime injects them per document with `ensureStyles`). Minified in the build. */
/** The design tokens (`tokens.css`), minified. */
export const tokensCss: string = tokens;
/** The scoped component classes (`base.css`), minified. */
export const baseCss: string = base;

/** tokens.css + base.css, the pair every consumer needs. */
export const libraryCss: string = `${tokens}\n${base}`;
