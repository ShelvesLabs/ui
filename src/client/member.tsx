import { createElement } from "react";
import type { ComponentType, ReactNode } from "react";
import type { HostUiPort } from "../host-port";
import { useMember, useSh } from "../provider";

type MemberProps = Record<string, unknown>;

// The member at `path` (`controls.ToggleRow`), when the port holds it at revision 1, the one whose
// props the wrappers pass; a member without an entry in `revisions` is at revision 1.
export function memberOf(ui: HostUiPort, path: string): ComponentType<MemberProps> | undefined {
  const [family, name] = path.split(".");
  const members = (ui as Record<string, unknown>)[family] as MemberProps | undefined;
  const revision: unknown = ui.revisions?.[path];
  return revision === undefined || revision === 1
    ? (members?.[name] as ComponentType<MemberProps> | undefined)
    : undefined;
}

// Draws the client's member at `path` with its revision's props; the fallback when the port lacks
// the member, holds it at another revision, or its render throws.
export function useClientMember(path: string, props: MemberProps, fallback: ReactNode): ReactNode {
  const { ui } = useSh();
  const member = memberOf(ui, path);
  return useMember(ui, path, member && createElement(member, props), () => fallback);
}
