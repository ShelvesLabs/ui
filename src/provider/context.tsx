import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { HostUiPort } from "../host-port";
import type { ShDensity, ShInputMode, ShLook } from "../kernel";

/**
 * What `useSh()` answers: the closest root's plugin id, UI port, input mode and the density and look that apply.
 */
export interface ShContextValue {
  /** The id of the closest provider root, or null outside any provider. */
  readonly pluginId: string | null;
  /** The host's UI port; empty when the host gave none. */
  readonly ui: HostUiPort;
  /** `gamepad` or `pointer`; `gamepad` outside any provider. */
  readonly input: ShInputMode;
  /** The density of the closest provider that sets one; unset, the page's own applies. */
  readonly density?: ShDensity;
  /** The stylesheet text of the closest provider that passes one, which the dialogs it opens hold
   *  where the host draws them. */
  readonly css?: string;
  /** The look that applies: the host's forced look, else that of the closest provider that sets
   *  one; unset, the page's own applies. */
  readonly look?: ShLook;
  /** True when the look is the one the host forced. */
  readonly lookForced?: boolean;
}

const EMPTY_UI: HostUiPort = Object.freeze({});
const DEFAULT_CONTEXT: ShContextValue = Object.freeze({
  pluginId: null,
  ui: EMPTY_UI,
  input: "gamepad",
});

export const ShContext = /* @__PURE__ */ createContext<ShContextValue>(DEFAULT_CONTEXT);
export const IndentContext = /* @__PURE__ */ createContext(0);

/** Host UI, plugin id and input mode of the closest `ShProvider`. */
export function useSh(): ShContextValue {
  return useContext(ShContext);
}

/** Current nesting level for rows (children of a toggle row are one level deeper). */
export function useShIndent(): number {
  return useContext(IndentContext);
}

/** Re-provides a context without adding DOM, for elements the host's modal stack renders. */
export function ShContextBridge(props: {
  /** The context to give again, as read by {@link useSh} outside the modal. */
  value: ShContextValue;
  /** What the modal stack draws. */
  children?: ReactNode;
}) {
  return <ShContext.Provider value={props.value}>{props.children}</ShContext.Provider>;
}

/** Sets the row nesting level of its children. */
export function ShIndent(props: {
  /** The nesting level, 0 for the page's own rows. */
  level: number;
  /** The rows drawn at that level. */
  children?: ReactNode;
}) {
  return <IndentContext.Provider value={props.level}>{props.children}</IndentContext.Provider>;
}
