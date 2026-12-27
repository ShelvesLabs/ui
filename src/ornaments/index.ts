// The `@shelveslabs/ui/ornaments` entry: symbols of the plugin's own drawn on a box's corner,
// along a title and behind a box's content, apart from the package entry as only the plugins that
// dress their screens pay for it. Its rules are in the base stylesheet.
export { ShOrnament, ShOrnamentLine } from "./ornament";
export type {
  ShOrnamentCorner,
  ShOrnamentLineProps,
  ShOrnamentProps,
  ShOrnamentSource,
} from "./ornament";
export { readShSymbols } from "./read";
export type { ShSymbols } from "./read";
export { ShScatter } from "./scatter";
export type { ShScatterPlace, ShScatterProps } from "./scatter";
