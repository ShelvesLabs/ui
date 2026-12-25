import { createContext, useEffect, useState } from "react";
import type { HostUiPort } from "../host-port";

/** How many times the closest root's port told of a change; the pieces that lend a member read it,
 *  so they draw again and look at the port once more. */
export const PortRevision = /* @__PURE__ */ createContext(0);

function listen(ui: HostUiPort, changed: () => void): (() => void) | undefined {
  try {
    const stop = ui.subscribe?.(changed);
    return typeof stop === "function" ? stop : undefined;
  } catch {
    return undefined;
  }
}

/** The revision of `ui`, raised once for the notices of one task while the caller is drawn. */
export function usePortRevision(ui: HostUiPort): number {
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let held = true;
    let told = false;
    const stop = listen(ui, () => {
      if (told) return;
      told = true;
      queueMicrotask(() => {
        told = false;
        if (held) setRevision((n) => n + 1);
      });
    });
    return () => {
      held = false;
      stop?.();
    };
  }, [ui]);
  return revision;
}
