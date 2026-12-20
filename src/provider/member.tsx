import { Component, createElement, useContext, useState } from "react";
import type { ComponentType, ReactNode } from "react";
import type { HostUiPort } from "../host-port";
import { useSh } from "./context";
import type { ShContextValue } from "./context";
import { useKeptFocus } from "./kept-focus";
import { PortRevision } from "./port-notices";

// What an error says of itself on one line, cut short: its name and message, never its stack. A
// thrown function would say its source, so only its kind is told.
const describe = (error: unknown): string =>
  (typeof error === "function" ? "function" : String(error)).split("\n", 1)[0].slice(0, 120);

// The error a boundary last sent on to the caller's own boundary. The next boundary up reads it
// to tell an error of the caller's content from one of its member.
let sentOn: unknown;

interface BoundaryProps {
  // Given around a member only: where its error is told, and what gives its place to the fallback.
  ui?: HostUiPort;
  path?: string;
  threw?: (threw: boolean) => void;
  children?: ReactNode;
}

let Boundary: ComponentType<BoundaryProps> | undefined;

// Built at the first render, not when the module is evaluated: a host may bundle the library over
// a React it binds later.
function boundary(): ComponentType<BoundaryProps> {
  Boundary ??= class extends Component<BoundaryProps, { caught?: [unknown] }> {
    static getDerivedStateFromError(error: unknown) {
      return { caught: [error] };
    }

    // Only a member's own error gets here, after the commit that drew nothing in its place: the
    // host hears of it outside any render.
    componentDidCatch(error: unknown) {
      const { ui, path, threw } = this.props as Required<BoundaryProps>;
      threw(true);
      try {
        ui.reportFailure?.(path, describe(error));
      } catch {
        // The fallback is drawn, whatever the report does.
      }
    }

    render() {
      // No state until an error is caught.
      const caught = this.state?.caught;
      if (!caught) return this.props.children;
      if (this.props.threw && caught[0] !== sentOn) return null;
      sentOn = caught[0];
      throw sentOn;
    }
  };
  return Boundary;
}

// What the caller gave a member to draw inside it. An error from there is the caller's: it goes
// on to the caller's own boundary and is no failure of the member.
export const callerContent = (content: ReactNode): ReactNode =>
  createElement(boundary(), null, content);

// Draws `drawn`, the element of the client's member at `path`, while the port holds the member,
// and the fallback otherwise. A member that throws is told to the host once and gives its place
// to the fallback for good.
export function useMember(
  ui: HostUiPort,
  path: string,
  drawn: ReactNode,
  fallback: () => ReactNode,
): ReactNode {
  const [threw, setThrew] = useState(false);
  return drawn && !threw
    ? createElement(boundary(), { ui, path, threw: setThrew }, drawn)
    : fallback();
}

type MemberProps = Record<string, unknown>;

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

// Whether a piece may draw the client's member: it has props for it, and the root is not in the
// own look, which draws the library's pieces only.
export const lendable = (ctx: ShContextValue, props: object | undefined): boolean =>
  props !== undefined && ctx.look !== "own";

// Draws the client's member at `path` with its revision's props; the fallback when there are no
// props for it, in the own look, when the port lacks the member, holds it at another revision, or
// its render throws.
export function useClientMember(
  path: string,
  props: MemberProps | undefined,
  fallback: ReactNode,
): ReactNode {
  const ctx = useSh();
  useContext(PortRevision);
  const { ui } = ctx;
  const member = lendable(ctx, props) ? memberOf(ui, path) : undefined;
  return useKeptFocus(
    member !== undefined,
    ui,
    useMember(ui, path, member && createElement(member, props), () => fallback),
  );
}
