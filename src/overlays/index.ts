// The `@shelveslabs/ui/overlays` entry: a side navigation and a search drawn as a layer over a
// screen that the client's navigation does not reach, so the pieces move the focus themselves. It
// is apart from the package entry as only the plugins that draw over a screen pay for them. Their
// rules are in the base stylesheet.
export { ShOverlaySearch } from "./overlay-search";
export type { ShOverlaySearchProps } from "./overlay-search";
export { ShSideNav } from "./side-nav";
export type { ShSideNavProps } from "./side-nav";
