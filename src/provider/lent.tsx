import { createElement, useContext, useEffect } from "react";
import type { ReactNode } from "react";
import type { HostUiPort } from "../host-port";
import { useSh, useShIndent } from "./context";
import type { ShContextValue } from "./context";
import { useKeptFocus } from "./kept-focus";
import { HeldPiece, useLateMember } from "./late-member";
import { lendable, useMember } from "./member";
import { memberOf } from "./member-of";
import { PortRevision } from "./port-notices";

// The client's rows, buttons and fields take their side inset from what holds them, so a lent one
// sits in the library's frame, which the stylesheet insets for the surface the root is on. A
// toggle row's frame says so, for the room the client's switch keeps at the row's end in a panel.
// A field's frame is the library's input box, whose class gives the client's field its look.
export type LentFrame = "row" | "switch" | "button" | "field";

const FRAME_CLASS: Record<LentFrame, string> = {
  row: "sh-member-row",
  switch: "sh-member-row sh-member-row--switch",
  button: "sh-member-button",
  field: "sh-input",
};

function Frame(p: { kind: LentFrame; level: number; children: ReactNode }) {
  const indented = p.kind === "row" || p.kind === "switch";
  return (
    <div
      className={FRAME_CLASS[p.kind]}
      data-sh-indent={indented && p.level > 0 ? String(Math.min(p.level, 3)) : undefined}
    >
      {p.children}
    </div>
  );
}

const UNSET: readonly unknown[] = [undefined, null, false];

// True when every prop the caller set is one of `taken`, the names the client's member stands for;
// any other, `own` included, is drawn by the library's own piece alone.
export const setOnly = (props: object, taken: string): boolean =>
  Object.entries(props).every(
    ([name, value]) => UNSET.includes(value) || taken.split(" ").includes(name),
  );

// The client's rows take their texts as text only.
export const textOrNone = (value: unknown): boolean =>
  value === undefined || typeof value === "string";

// The members each port was told of, so the host hears of each once for the port's life.
const toldCompact = new WeakMap<HostUiPort, Set<string>>();

function tellCompact(ui: HostUiPort, path: string) {
  const told = toldCompact.get(ui) ?? new Set<string>();
  if (told.has(path)) return;
  toldCompact.set(ui, told.add(path));
  try {
    ui.reportFallback?.(path, "compact");
  } catch {
    // The piece is drawn, whatever the report does.
  }
}

// The client draws its rows, buttons and fields at one size, so in the compact density the
// library's own piece takes their place, and the host hears of it after the draw; the member stays
// good for the plugin's other roots.
function useSized(ctx: ShContextValue, path: string, props: object | undefined) {
  const { ui } = ctx;
  const held = lendable(ctx, props) ? memberOf(ui, path) : undefined;
  const compact = ctx.density === "compact";
  const replaced = compact && held !== undefined;
  useEffect(() => {
    if (replaced) tellCompact(ui, path);
  }, [ui, path, replaced]);
  return compact ? undefined : held;
}

// Draws the client's member at `path` in its frame with `props`, its revision's, or `own` when
// there are none: the caller asked for something only the library's piece draws. `own` also takes
// the member's place in the own look, when the port lacks it, holds it at another revision, or it
// throws. A member the port gets later is drawn once the user lets the piece go; one that holds the
// caller's content, once the piece is mounted anew.
export function useLent(
  kind: LentFrame,
  path: string,
  props: Record<string, unknown> | undefined,
  own: ReactNode,
  indent?: number,
): ReactNode {
  const ctx = useSh();
  useContext(PortRevision);
  const inherited = useShIndent();
  const { member, held } = useLateMember(path, useSized(ctx, path, props));
  return useKeptFocus(
    member,
    ctx.ui,
    useMember(
      ctx.ui,
      path,
      member && (
        <Frame kind={kind} level={indent ?? inherited}>
          {createElement(member, props)}
        </Frame>
      ),
      () => <HeldPiece.Provider value={held}>{own}</HeldPiece.Provider>,
    ),
  );
}
