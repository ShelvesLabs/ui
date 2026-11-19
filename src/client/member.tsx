import { Component, createElement } from "react";
import type { ComponentType, ReactNode } from "react";
import type { HostUiPort } from "../host-port";
import { useSh } from "../provider";

type MemberProps = Record<string, unknown>;

// The revision whose props the wrappers pass.
const KNOWN_REVISION = 1;

// The member at `path` (`controls.ToggleRow`), when the port holds it at the known revision.
function memberOf(ui: HostUiPort, path: string): ComponentType<MemberProps> | undefined {
  const [family, name] = path.split(".");
  const members = (ui as Record<string, unknown>)[family] as MemberProps | undefined;
  const revision = ui.revisions?.[path] ?? 1;
  return revision === KNOWN_REVISION
    ? (members?.[name] as ComponentType<MemberProps> | undefined)
    : undefined;
}

interface GuardProps {
  fallback: ReactNode;
  children?: ReactNode;
}

let Guard: ComponentType<GuardProps> | undefined;

// Built at the first render, not when the module is evaluated: a host may bundle the library over
// a React it binds later.
function guard(): ComponentType<GuardProps> {
  Guard ??= class extends Component<GuardProps, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
      return { failed: true };
    }

    render() {
      return this.state.failed ? this.props.fallback : this.props.children;
    }
  };
  return Guard;
}

// Draws the client's member with its revision's props, inside a box of the library's when
// `frame` names its class; the fallback when the port lacks the member, holds it at another
// revision, or its render throws.
export function ClientMember(p: {
  path: string;
  props: MemberProps;
  fallback: ReactNode;
  frame?: string;
}) {
  const { ui } = useSh();
  const member = memberOf(ui, p.path);
  if (!member) return p.fallback;
  const drawn = createElement(member, p.props);
  return createElement(
    guard(),
    { fallback: p.fallback },
    p.frame ? createElement("div", { className: p.frame }, drawn) : drawn,
  );
}
