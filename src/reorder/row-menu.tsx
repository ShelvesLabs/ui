import { useEffect, useRef } from "react";
import { useShActionMenu } from "../choice";
import type { ShMenuAction } from "../choice";
import { focusElement } from "../focus";
import { useSh } from "../provider";
import { ROW, TARGET } from "./order";

// Placed against the row's right edge, out of the actions' flow, so opening moves nothing.
const MENU_ANCHOR = { position: "absolute", right: 0, top: "50%" } as const;

const targetIn = (row: Element | null | undefined) =>
  row?.querySelector<HTMLElement>(`[${TARGET}]`) ?? null;

/** A row's menu: the client's menu through the host, else the library's own list under the row.
 *  Closing gives focus back to the row's target, or to a neighbor's when an entry took the row
 *  away. */
export function RowMenu(p: {
  actions: ReadonlyArray<ShMenuAction>;
  title: string;
  onClose: () => void;
}) {
  const { ui } = useSh();
  const menu = useShActionMenu({ actions: p.actions, menuTitle: p.title });
  const anchor = useRef<HTMLSpanElement>(null);
  const shown = useRef(false);
  const { open, triggerRef, expanded } = menu;
  const { onClose } = p;
  useEffect(() => {
    const row = anchor.current?.closest(`[${ROW}]`);
    const target = targetIn(row);
    const neighbor = targetIn(row?.nextElementSibling) ?? targetIn(row?.previousElementSibling);
    triggerRef.current = target;
    open();
    return () => {
      if (target && !target.isConnected && neighbor?.isConnected) focusElement(ui, neighbor);
    };
    // Opens once; a new press mounts a new menu.
  }, []);
  useEffect(() => {
    if (expanded) shown.current = true;
    else if (shown.current) onClose();
  }, [expanded, onClose]);
  return (
    <span className="sh-dropdown" style={MENU_ANCHOR} ref={anchor}>
      {menu.list}
    </span>
  );
}
