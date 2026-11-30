import type { HostUiPort } from "../host-port";
import type { ShLook } from "../kernel";

/** The look the host forces through the port, or null; anything but a look reads as none. */
export function forcedLookOf(ui: HostUiPort): ShLook | null {
  const look = ui.look?.current();
  return look === "client" || look === "own" ? look : null;
}
