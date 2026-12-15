import type { ReactNode } from "react";

/** Where a state is drawn: one of the client's surfaces at the Deck's size, or loose. */
export type GallerySurface =
  | "qam"
  | "sidecar"
  | "nav"
  | "page"
  | "screen"
  | "wide"
  | "modal"
  | "inline";

/** One drawn state of a piece. The forced parts use the library's own class and attributes. */
export interface GalleryState {
  /** What the state shows, in a few words. */
  label: string;
  render: () => ReactNode;
  /** Elements shown focused: they get `sh-focus`, their ancestors `sh-focus-within`. */
  focus?: string;
  /** Element clicked once after mounting, to open a list or a menu. */
  open?: string;
  /** An attribute the piece sets during a gesture: [selector, name, value]. */
  mark?: [string, string, string];
  /** Padding on the sides, at the density's row inset. */
  inset?: boolean;
  /** Room under the state for a list that opens over what follows. */
  room?: number;
}

/** States drawn on one surface. */
export interface GalleryPanel {
  surface: GallerySurface;
  states: GalleryState[];
}

/** A use to copy, as a plugin writes it. */
export interface GalleryExample {
  title: string;
  code: string;
}

/** Another public value an entry covers, exported from another entry of the package. */
export interface GalleryPart {
  name: string;
  entry: string;
}

/** One public value of the package, with what it shows and how it is used. */
export interface GalleryEntry {
  /** The exported name. */
  name: string;
  /** Other names of the same package entry drawn or used with it. */
  with?: string[];
  /** Names from other package entries that belong with it, such as a lent component's wrapper. */
  parts?: GalleryPart[];
  /** The package entry that exports it: `.` or a subpath such as `./pickers`. */
  entry: string;
  /** The client's component it follows; absent for a piece of the library's own design. */
  client?: string;
  summary: string;
  /** Empty for a value with no look of its own. */
  panels: GalleryPanel[];
  examples: GalleryExample[];
}

/** Entries that belong together, in the order a reader meets them. */
export interface GalleryFamily {
  id: string;
  title: string;
  summary: string;
  entries: GalleryEntry[];
}

/** For the actions a state does not follow. */
export const noop = () => undefined;
