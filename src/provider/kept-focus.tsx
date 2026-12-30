import { Component, createContext, createElement, useContext } from "react";
import type { ComponentType, ReactNode, RefObject } from "react";
import type { HostUiPort } from "../host-port";

/** The element of the closest root, whose document holds the focus its pieces take. */
export const RootElement = /* @__PURE__ */ createContext<RefObject<HTMLElement | null> | null>(
  null,
);

const FOCUSABLE = "button, input, select, textarea, [tabindex]";

// An element on the way from the focused one up to the root, and where it sits in its parent.
interface Place {
  node: Element;
  parent: Element;
  at: number;
}

const indexIn = (parent: Element, node: Element) =>
  Array.prototype.indexOf.call(parent.children, node);

function focusPath(root: HTMLElement | null | undefined): Place[] | null {
  const focused = root?.ownerDocument.activeElement;
  if (!root || !focused || focused === root || !root.contains(focused)) return null;
  const path: Place[] = [];
  for (let node = focused; node !== root && node.parentElement; node = node.parentElement) {
    path.push({ node, parent: node.parentElement, at: indexIn(node.parentElement, node) });
  }
  return path;
}

const focusables = (element: Element): Element[] => [
  ...(element.matches(FOCUSABLE) ? [element] : []),
  ...element.querySelectorAll(FOCUSABLE),
];

function moveFocus(ui: HostUiPort, element: Element) {
  try {
    if (ui.focus?.moveTo?.(element)) return;
  } catch {
    // The element's own focus is tried next.
  }
  (element as HTMLElement).focus?.();
}

// Whether the focused element is still drawn, or something else took the focus since.
function heldElsewhere(focused: Element): boolean {
  const { activeElement, body } = focused.ownerDocument;
  return focused.isConnected || (activeElement !== null && activeElement !== body);
}

// The element in `next` at the rank `focused` had among the focusable elements of `gone`.
function inPlace(gone: Element, next: Element, focused: Element): Element {
  const ranked = focusables(next);
  return ranked[focusables(gone).indexOf(focused)] ?? ranked[0] ?? next;
}

// After a piece was drawn again as another one, the focus it held goes to the piece in its place,
// the element of the same rank; only when nothing else took the focus meanwhile.
function regain(path: Place[], ui: HostUiPort) {
  const focused = path[0].node;
  if (heldElsewhere(focused)) return;
  const gone = path.find((place) => !place.node.isConnected && place.parent.isConnected);
  const next = gone?.parent.children[gone.at];
  if (gone && next) moveFocus(ui, inPlace(gone.node, next, focused));
}

interface KeptProps {
  // The client's member drawn; undefined for the library's own piece.
  member: unknown;
  ui: HostUiPort;
  root: RefObject<HTMLElement | null> | null;
  children?: ReactNode;
}

let Kept: ComponentType<KeptProps> | undefined;

// A class, for the focus as it is before React changes the document. Built at the first render,
// as the member boundary is.
function kept(): ComponentType<KeptProps> {
  Kept ??= class extends Component<KeptProps> {
    getSnapshotBeforeUpdate(before: KeptProps) {
      return before.member === this.props.member ? null : focusPath(this.props.root?.current);
    }

    componentDidUpdate(_props: KeptProps, _state: unknown, path: Place[] | null) {
      if (path) regain(path, this.props.ui);
    }

    render() {
      return this.props.children;
    }
  };
  return Kept;
}

/** Draws `content`, and keeps the focus in its place when it swaps between the client's member
 *  and the library's own piece, or from one member to another. */
export function useKeptFocus(member: unknown, ui: HostUiPort, content: ReactNode): ReactNode {
  const root = useContext(RootElement);
  return createElement(kept(), { member, ui, root }, content);
}
