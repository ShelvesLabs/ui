// A section of a plugin's drawn into an element that is not its own, such as one inside a tab of the
// client's: in a root of its own where the bound ReactDOM makes roots, else by portal from a tree
// already on screen.
import type { ReactNode } from "react";
import { useEffect, useState } from "./core";
import { createHostRoot, createPortal } from "./dom";
import { boundDom } from "./dom-binding";
import type { ShReactRoot } from "./dom-binding";

/**
 * Whether a place has drawn its section and, while it waits, for what: `no-renderer`, no ReactDOM is
 * bound; `no-carrier`, that ReactDOM makes no roots and the place's `Carrier` is not mounted;
 * `no-element`, there is no element in a document.
 */
export type ShPlaceAnswer =
  | { readonly state: "drawn" }
  | {
      readonly state: "waiting";
      readonly reason: "no-renderer" | "no-carrier" | "no-element";
    };

/**
 * What {@link createHostPlace} takes.
 */
export interface ShHostPlaceOptions {
  /** The section, in a `ShProvider` of its own: no root of the plugin's sits around it. */
  readonly children: unknown;
  /** The element that is the section's alone, or nothing while there is none. */
  element(): Element | null | undefined;
  /** Hears the first answer, before the call returns, and each change. */
  onAnswer?(answer: ShPlaceAnswer): void;
}

/**
 * A section's place, as {@link createHostPlace} makes it.
 */
export interface ShHostPlace {
  /**
   * Mount it in a tree already on screen where the ReactDOM makes no roots. It draws nothing where it
   * is; the client's contexts reach the section from there, and its errors go to the boundary there.
   */
  readonly Carrier: () => ReactNode;
  /** Looks again: call it once a ReactDOM is bound or the element may have changed. */
  look(): ShPlaceAnswer;
  /** Takes the section out and leaves the element empty. */
  close(): void;
}

type Reason = Extract<ShPlaceAnswer, { state: "waiting" }>["reason"];

const inDocument = (element: Element | null | undefined) => (element?.isConnected ? element : null);

function waitsFor(carried: boolean, element: Element | null): Reason | undefined {
  const dom = boundDom();
  if (!dom) return "no-renderer";
  if (!dom.createRoot && !carried) return "no-carrier";
  return element ? undefined : "no-element";
}

const answerFor = (reason: Reason | undefined): ShPlaceAnswer =>
  reason ? { state: "waiting", reason } : { state: "drawn" };

// Where the carrier draws by portal: nowhere while the section has a root of its own.
const portalAt = (element: Element | null) => (boundDom()?.createRoot ? null : element);

// Draws in a root of the section's own, one per element; nothing where the ReactDOM makes none.
function ownRoot(children: unknown) {
  let at: Element | null = null;
  let root: ShReactRoot | undefined;
  return (element: Element | null) => {
    if (element !== at) {
      root?.unmount();
      root = element ? createHostRoot(element) : undefined;
      at = element;
    }
    // The same children leave the tree as it is, or draw it again after an error emptied it.
    root?.render(children);
  };
}

/**
 * Draws a section in an element that comes and goes, and tells whether it is drawn. The same element
 * keeps what is drawn in it; another one gets the section mounted anew.
 *
 * @example
 * const place = createHostPlace({
 *   children: <ShProvider pluginId="my-plugin" ui={port} css={libraryCss}><Section /></ShProvider>,
 *   element: () => tab.element(),
 *   onAnswer: (answer) => log.info(answer.state),
 * });
 */
export function createHostPlace(o: ShHostPlaceOptions): ShHostPlace {
  const drawInRoot = ownRoot(o.children);
  let carry: ((at: Element | null) => void) | undefined;
  let told: string | undefined;
  let closed = false;

  const tell = (answer: ShPlaceAnswer) => {
    const now = JSON.stringify(answer);
    if (now !== told && !closed) {
      told = now;
      o.onAnswer?.(answer);
    }
    return answer;
  };
  const look = (): ShPlaceAnswer => {
    const element = closed ? null : inDocument(o.element());
    const reason = waitsFor(carry !== undefined, element);
    const at = reason ? null : element;
    drawInRoot(at);
    carry?.(portalAt(at));
    return tell(answerFor(reason));
  };
  const Carrier = (): ReactNode => {
    const [to, setTo] = useState(null) as [Element | null, (at: Element | null) => void];
    useEffect(() => {
      carry = setTo;
      look();
      return () => {
        carry = undefined;
        look();
      };
    }, []);
    return to && (createPortal(o.children, to) as ReactNode);
  };
  look();
  return {
    Carrier,
    look,
    close() {
      closed = true;
      look();
    },
  };
}
