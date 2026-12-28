import type { HostUiPort } from "../host-port";
import { askHost } from "../provider";

export type HostChoice = NonNullable<HostUiPort["choice"]>;

// The element an activation came from: the client's menu opens there, as its own dropdown's
// list does.
export function anchorOf(evt: unknown): unknown {
  const target = (evt as { currentTarget?: unknown } | undefined)?.currentTarget;
  return typeof target === "object" && target !== null ? target : undefined;
}

/** Whether the host opened `menu` at `target`; the port is asked at every activation. */
export const opensMenu = (choice: HostChoice, menu: unknown, target: unknown) =>
  askHost(() => choice.openMenu?.(menu, target)) !== null;
