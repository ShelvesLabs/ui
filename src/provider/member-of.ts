import type { ComponentType } from "react";
import type { HostUiPort } from "../host-port";

export type MemberProps = Record<string, unknown>;

// The member at `path` (`controls.ToggleRow`), when the port holds it at revision 1, the one whose
// props the library passes; a member without an entry in `revisions` is at revision 1.
export function memberOf(ui: HostUiPort, path: string): ComponentType<MemberProps> | undefined {
  const [family, name] = path.split(".");
  const members = (ui as Record<string, unknown>)[family] as MemberProps | undefined;
  const revision: unknown = ui.revisions?.[path];
  return revision === undefined || revision === 1
    ? (members?.[name] as ComponentType<MemberProps> | undefined)
    : undefined;
}
