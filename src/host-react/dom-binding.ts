// The bound ReactDOM, apart from the React stand-in so binding another React can drop it.

/** A root a ReactDOM makes in a container. */
export interface ShReactRoot {
  /** Draws `children` in the container, in place of what was there. */
  render(children: unknown): void;
  /** Takes the tree out of the container. */
  unmount(): void;
}

/** The ReactDOM members the stand-in uses; `createRoot` may be missing. */
export interface ShReactDom {
  /** Draws `children` in `container` from inside a tree already on screen. */
  createPortal(children: unknown, container: Element): unknown;
  /** Makes a root of its own in `container`. */
  readonly createRoot?: (container: Element) => ShReactRoot;
}

let dom: ShReactDom | null = null;

/** Binds the ReactDOM of the React bound before it; `null` or none takes it away. */
export function bindHostReactDom(given?: ShReactDom | null): void {
  dom = given ?? null;
}

export const boundDom = (): ShReactDom | null => dom;
