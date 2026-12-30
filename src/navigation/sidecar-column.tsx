import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import type { CSSProperties, FocusEvent, KeyboardEvent, ReactNode, RefObject } from "react";
import { ShFocusable, closeOnCancel, focusElement, hasFocusTarget } from "../focus";
import type { ShDirection } from "../focus";
import type { HostUiPort } from "../host-port";
import { cx } from "../kernel";
import { ShProvider, useSh } from "../provider";
import { firstStop, heldFocus } from "./stops";

/**
 * Where a {@link ShSidecarColumn} draws: a box in a document, in CSS pixels of its window.
 */
export interface ShColumnArea {
  /** The document the box lies in. */
  readonly document: Document;
  /** The box's left edge, from the window's left. */
  readonly left: number;
  /** The box's top edge; 0 when absent. */
  readonly top?: number;
  /** The box's width. */
  readonly width: number;
  /** The box's height. */
  readonly height: number;
  /**
   * The column is in the flow of the element it draws in, as tall as what it shows, for an element
   * with no height of its own; the other sizes are not used.
   */
  readonly grows?: boolean;
}

/**
 * A space that can change: the area now, or null while there is none, and a way to hear that it
 * changed. `area` answers the same object for as long as nothing changed.
 */
export interface ShColumnSpace {
  /** The area now, or null while there is none. */
  area(): ShColumnArea | null;
  /** Calls `listener` after the area changed or went away; answers the remover. */
  subscribe(listener: () => void): () => void;
}

/**
 * Props of {@link ShSidecarColumn}.
 */
export interface ShSidecarColumnProps {
  /** The space to draw in, followed while the column is mounted. */
  space: ShColumnSpace;
  /** B or Escape inside the column. */
  onClose: () => void;
  /** Accessible name of the column. */
  label: string;
  /** A direction press took the focus out of the column, with the direction. */
  onLeave?: (dir: ShDirection) => void;
  /**
   * The directions that may take the focus out, which depend on the side the space is on; a
   * press in another one brings it back to the stop it left, and up or down past the first or last
   * stop stays there unless named. Left and right by default.
   */
  exits?: ReadonlyArray<ShDirection>;
  /**
   * Whether focus goes in when the column opens; a number takes it in at opening and again each
   * time it changes, as when the caller's own press enters the column. @default true
   */
  focusIn?: boolean | number;
  /**
   * Draws the column in a container of its own in the body of the area's document, as ReactDOM's
   * `createPortal` does, for an area in another document. There the column is outside the tree of
   * the page that mounts it, where the client's navigation hears the D-pad and its shortcuts, so
   * neither reaches it. Without it the column draws in place.
   */
  portal?: (children: ReactNode, container: Element) => ReactNode;
  /** The pointer goes through the box to what lies under it, for content that only shows. */
  passPointer?: boolean;
  /** What the column shows, usually a ShSidecarPanel. */
  children?: ReactNode;
  /** Added to the column's root. */
  className?: string;
}

function useArea(space: ShColumnSpace): ShColumnArea | null {
  const subscribe = useCallback((changed: () => void) => space.subscribe(changed), [space]);
  const read = useCallback(() => space.area(), [space]);
  return useSyncExternalStore(subscribe, read, read);
}

// In the flow it still fills the element once that has a height.
const boxOf = (area: ShColumnArea): CSSProperties =>
  area.grows
    ? { position: "relative", width: "100%", height: "100%" }
    : {
        position: "fixed",
        left: area.left,
        top: area.top ?? 0,
        width: area.width,
        height: area.height,
      };

const placement = (area: ShColumnArea, passPointer?: boolean): CSSProperties => ({
  ...boxOf(area),
  boxSizing: "border-box",
  pointerEvents: passPointer ? "none" : undefined,
});

// Whether focus is inside the column that goes, or lost with it, and its earlier holder is still there.
function givesBack(own: HTMLElement, before: Element): boolean {
  const now = heldFocus(own.ownerDocument);
  return before.isConnected && !own.contains(before) && (!now || own.contains(now));
}

// Focus goes back to where it was when the column goes with focus inside it.
function useFocusBack(root: RefObject<HTMLElement | null>, ui: HostUiPort) {
  useLayoutEffect(() => {
    const own = root.current;
    const doc = own?.ownerDocument;
    const before = doc && heldFocus(doc);
    return () => {
      if (before && own && givesBack(own, before)) focusElement(ui, before);
    };
  }, []);
}

const enter = (own: HTMLElement, ui: HostUiPort) =>
  own.contains(heldFocus(own.ownerDocument)) || focusElement(ui, firstStop(own));

// Content that draws its stops later takes the focus as the first one comes.
function enterWhenReady(own: HTMLElement, ui: HostUiPort): (() => void) | undefined {
  if (enter(own, ui)) return undefined;
  const Observer = own.ownerDocument.defaultView?.MutationObserver;
  const later = Observer && new Observer(() => enter(own, ui) && later?.disconnect());
  later?.observe(own, { childList: true, subtree: true });
  return () => later?.disconnect();
}

// Focus moves in once the content has a stop, unless something inside took it first.
function useFocusIn(
  root: RefObject<HTMLElement | null>,
  ui: HostUiPort,
  focusIn: boolean | number,
) {
  useEffect(() => {
    const own = root.current;
    if (!own || focusIn === false) return undefined;
    return enterWhenReady(own, ui);
  }, [focusIn]);
}

interface Edge {
  root: RefObject<HTMLElement | null>;
  last: RefObject<Element | null>;
  ui: HostUiPort;
  p: ShSidecarColumnProps;
}

// After a direction press the client has moved the focus: out of the column means its edge.
function afterPress(edge: Edge, dir: ShDirection) {
  const own = edge.root.current;
  if (!own || !leftBy(own)) return;
  if (leadsOut(edge.p, dir)) edge.p.onLeave?.(dir);
  else focusElement(edge.ui, edge.last.current ?? firstStop(own));
}

const SIDES: ReadonlyArray<ShDirection> = ["left", "right"];

const exitsOf = (p: ShSidecarColumnProps) => p.exits ?? SIDES;

const leadsOut = (p: ShSidecarColumnProps, dir: ShDirection) => exitsOf(p).includes(dir);

// Up and down that do not lead out stay at the column's first and last stops under the client,
// which would otherwise scroll whatever lies behind the column to its end.
const heldEdges = (p: ShSidecarColumnProps) =>
  (["up", "down"] as const).filter((dir) => !leadsOut(p, dir));

const leftBy = (own: HTMLElement) => {
  const now = heldFocus(own.ownerDocument);
  return now !== null && !own.contains(now);
};

interface Pending {
  win: Window;
  id: number;
}

const cancel = (pending: Pending | null) => pending?.win.clearTimeout(pending.id);

function useEdge(edge: Edge) {
  const pending = useRef<Pending | null>(null);
  const latest = useRef(edge);
  useLayoutEffect(() => {
    latest.current = edge;
  });
  useEffect(() => () => cancel(pending.current), []);
  return (dir: ShDirection) => {
    const win = edge.root.current?.ownerDocument.defaultView;
    cancel(pending.current);
    pending.current = win
      ? { win, id: win.setTimeout(() => afterPress(latest.current, dir), 0) }
      : null;
    return false;
  };
}

function ColumnBody(props: { p: ShSidecarColumnProps; area: ShColumnArea }) {
  const { p } = props;
  const { ui, pluginId } = useSh();
  const root = useRef<HTMLElement | null>(null);
  const last = useRef<Element | null>(null);
  useFocusBack(root, ui);
  useFocusIn(root, ui, p.focusIn ?? true);
  const onDirection = useEdge({ root, last, ui, p });
  // Without the client's navigation, Escape from any control inside closes, as B does.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && !e.defaultPrevented && !hasFocusTarget(ui)) p.onClose();
  };
  return (
    <div
      className="sh-sidecar-column"
      style={placement(props.area, p.passPointer)}
      onKeyDown={onKeyDown}
    >
      <ShProvider
        pluginId={pluginId ?? ""}
        surface="sidecar"
        className={cx("sh-sidecar-column__root", p.className)}
      >
        <ShFocusable
          className="sh-sidecar-column__content"
          role="region"
          aria-label={p.label}
          flow="vertical"
          holdEdges={heldEdges(p)}
          elementRef={root}
          onDirection={onDirection}
          onFocus={(e: FocusEvent<HTMLElement>) => {
            last.current = e.target;
          }}
          {...closeOnCancel(ui, p.onClose)}
        >
          {p.children}
        </ShFocusable>
      </ShProvider>
    </div>
  );
}

// A container of the column's own in the area's document, for the caller's portal.
function useHolder(doc: Document, wanted: boolean): Element | null {
  const holder = useMemo(() => (wanted ? doc.createElement("div") : null), [doc, wanted]);
  useLayoutEffect(() => {
    if (!holder) return undefined;
    doc.body.appendChild(holder);
    return () => holder.remove();
  }, [doc, holder]);
  return holder;
}

function Placed(props: { p: ShSidecarColumnProps; area: ShColumnArea }) {
  const { portal } = props.p;
  const holder = useHolder(props.area.document, Boolean(portal));
  const body = <ColumnBody p={props.p} area={props.area} />;
  if (!portal) return body;
  return holder ? portal(body, holder) : null;
}

/**
 * A column drawn in a space the caller gives, on either side of the Quick Access panel or in any
 * box of a page, and moved with it while it changes. It draws in place, fixed to the area, in its
 * window's pixels or an ancestor's that holds fixed boxes (see {@link elementSpace}). Focus goes
 * in when it opens and back when it goes; B closes it through `onClose`, and the caller says which
 * directions lead out. It reads nothing of the client, and nothing of it stays once it is
 * unmounted.
 * @example
 * <ShSidecarColumn space={space} label="Crew" onClose={close}>
 *   <ShSidecarPanel tabs={tabs}>{body}</ShSidecarPanel>
 * </ShSidecarColumn>
 */
export function ShSidecarColumn(p: ShSidecarColumnProps) {
  const area = useArea(p.space);
  return area ? <Placed p={p} area={area} /> : null;
}
