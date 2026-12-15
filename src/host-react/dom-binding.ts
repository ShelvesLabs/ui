// The bound ReactDOM, apart from the React stand-in so binding another React can drop it.

/** A root a ReactDOM makes in a container. */
export interface ShReactRoot {
  render(children: unknown): void;
  unmount(): void;
}

/** The ReactDOM members the stand-in uses; `createRoot` may be missing. */
export interface ShReactDom {
  createPortal(children: unknown, container: Element): unknown;
  readonly createRoot?: (container: Element) => ShReactRoot;
}

let dom: ShReactDom | null = null;

/** Binds the ReactDOM of the React bound before it; `null` or none takes it away. */
export function bindHostReactDom(given?: ShReactDom | null): void {
  dom = given ?? null;
}

export const boundDom = (): ShReactDom | null => dom;
