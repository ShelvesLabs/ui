import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent, ReactNode, RefObject } from "react";
import { ShFocusable, closeOnCancel, focusElement, hasFocusTarget } from "../focus";
import type { HostUiPort } from "../host-port";
import { useSh } from "../provider";
import { firstStop } from "./stops";

/** Props of {@link ShListDetail}. */
export interface ShListDetailProps {
  /** The list: a {@link ShConversationList}, or any list whose items carry `data-sh-id`. */
  list: ReactNode;
  /** What the chosen item opens; without it the list stands alone. */
  detail?: ReactNode;
  /** Beside the list while nothing is open and both fit. */
  placeholder?: ReactNode;
  /** B or Escape inside the detail: the caller closes it. */
  onBack: () => void;
  /** The item that takes the focus back when the detail closes, by its `data-sh-id`. */
  backTo?: string;
  /** From this width of the piece, in CSS pixels, the list and the detail sit side by side;
   *  narrower, the detail takes the list's place. @default 560 */
  splitFrom?: number;
  /** Accessible name of the detail. */
  detailLabel?: string;
}

function observe(el: HTMLElement | null, changed: () => void) {
  const Sizes = el?.ownerDocument.defaultView?.ResizeObserver;
  if (!el || !Sizes) return () => {};
  const sizes = new Sizes(changed);
  sizes.observe(el);
  return () => sizes.disconnect();
}

function useWidth(box: RefObject<HTMLElement | null>): number {
  const [subscribe] = useState(() => (changed: () => void) => observe(box.current, changed));
  const read = () => box.current?.clientWidth ?? 0;
  return useSyncExternalStore(subscribe, read, read);
}

const byId = (list: HTMLElement | null, id: string | undefined) =>
  id === undefined
    ? null
    : (Array.from(list?.querySelectorAll<HTMLElement>("[data-sh-id]") ?? []).find(
        (el) => el.dataset.shId === id,
      ) ?? null);

interface Moves {
  list: RefObject<HTMLElement | null>;
  detail: RefObject<HTMLElement | null>;
  ui: HostUiPort;
}

function moveFocus(moves: Moves, open: boolean, backTo: string | undefined) {
  const { list, detail, ui } = moves;
  if (open) focusElement(ui, firstStop(detail.current));
  else focusElement(ui, byId(list.current, backTo) ?? firstStop(list.current));
}

// Opening moves the focus into the detail; closing gives it to the item it came from, or to the
// list's first stop when that item is gone. The item is the last one named while it was open, as
// the caller may drop the name with the detail.
function useFocusMoves(moves: Moves, open: boolean, backTo: string | undefined) {
  const was = useRef(open);
  const named = useRef(backTo);
  useLayoutEffect(() => {
    if (backTo !== undefined) named.current = backTo;
    if (was.current === open) return;
    was.current = open;
    moveFocus(moves, open, named.current);
  });
}

// Without the client's navigation, Escape from any control in the detail goes back; the column
// around it sees the key as taken.
function escapeBack(ui: HostUiPort, onBack: () => void) {
  if (hasFocusTarget(ui)) return undefined;
  return (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    e.preventDefault();
    onBack();
  };
}

function Detail(p: ShListDetailProps & { view: RefObject<HTMLElement | null> }) {
  const { ui } = useSh();
  return (
    <div className="sh-list-detail__detail" onKeyDown={escapeBack(ui, p.onBack)}>
      <ShFocusable
        className="sh-list-detail__view"
        role="region"
        aria-label={p.detailLabel}
        flow="vertical"
        elementRef={p.view}
        {...(hasFocusTarget(ui) ? closeOnCancel(ui, p.onBack) : {})}
      >
        {p.detail}
      </ShFocusable>
    </div>
  );
}

function Placeholder(p: { shown: boolean; children?: ReactNode }) {
  if (!p.shown || p.children === undefined) return null;
  return <div className="sh-list-detail__detail">{p.children}</div>;
}

const isOpen = (detail: ReactNode) => detail !== undefined && detail !== null;

/**
 * A list and the item it opens. With room for both they sit side by side, the list first in the
 * reading direction; narrower, the detail replaces the list. B in the detail goes back one level
 * through `onBack`, and the focus returns to the item named by `backTo`.
 *
 * @example
 * <ShListDetail
 *   list={<ShConversationList conversations={all} onSelect={setOpen} label="Chats" />}
 *   detail={open ? <Conversation id={open} /> : undefined}
 *   onBack={() => setOpen(undefined)}
 *   backTo={open}
 * />
 */
export function ShListDetail(p: ShListDetailProps) {
  const { ui } = useSh();
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLElement | null>(null);
  const open = isOpen(p.detail);
  const split = useWidth(box) >= (p.splitFrom ?? 560);
  useFocusMoves({ list, detail: view, ui }, open, p.backTo);
  return (
    <ShFocusable
      className="sh-list-detail"
      flow="horizontal"
      elementRef={box}
      data-sh-layout={split ? "split" : "stack"}
      data-sh-open={open ? true : undefined}
    >
      <div className="sh-list-detail__list" ref={list} hidden={open && !split}>
        {p.list}
      </div>
      {open ? (
        <Detail {...p} view={view} />
      ) : (
        <Placeholder shown={split}>{p.placeholder}</Placeholder>
      )}
    </ShFocusable>
  );
}
