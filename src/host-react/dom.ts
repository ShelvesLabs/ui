// The ReactDOM half of the stand-in, for a plugin whose host passes no React: it draws with the
// React and ReactDOM the caller gives, in a root of its own where that ReactDOM has `createRoot`
// and by portal where it has none.
import { Fragment, bindHostReact, createElement } from "./core";
import { bindHostReactDom, boundDom } from "./dom-binding";
import type { ShReactDom, ShReactRoot } from "./dom-binding";

/** The React and ReactDOM of the client page, each `undefined` when the page has none. */
export interface ShClientReact {
  /** The page's React. */
  react(): object | undefined;
  /** The page's ReactDOM. */
  dom(): ShReactDom | undefined;
}

// In a fragment made on the bound React, elements made before the binding are rebuilt on it.
const drawn = (children: unknown): unknown => createElement(Fragment, null, children);

/**
 * Binds the client page's React and ReactDOM, for a plugin whose host passes no React. Answers
 * false, and changes nothing, when the page has no React or no ReactDOM.
 *
 * @example
 * if (host?.React) bindHostReact(host.React, host.jsx);
 * else bindClientReact(clientReact);
 */
export function bindClientReact(client: ShClientReact): boolean {
  const react = client.react();
  const dom = client.dom();
  if (!react || !dom) return false;
  bindHostReact(react);
  bindHostReactDom(dom);
  return true;
}

function current(): ShReactDom {
  const dom = boundDom();
  if (dom === null)
    throw new Error("no ReactDOM is bound: call bindClientReact(client) or bindHostReactDom(dom)");
  return dom;
}

/** The bound ReactDOM's `createPortal`: `children` drawn in `container` from a tree on screen. */
export const createPortal = (children: unknown, container: Element): unknown =>
  current().createPortal(drawn(children), container);

/**
 * A root of its own in `container`, or `undefined` where the ReactDOM given has no `createRoot`:
 * there, mount with {@link createPortal} inside a tree already on screen.
 */
export function createHostRoot(container: Element): ShReactRoot | undefined {
  const root = current().createRoot?.(container);
  return (
    root && {
      render: (children: unknown) => root.render(drawn(children)),
      unmount: () => root.unmount(),
    }
  );
}
