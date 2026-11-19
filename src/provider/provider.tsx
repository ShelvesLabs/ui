import { createContext, useContext, useEffect, useMemo, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { HostUiPort } from "../host-port";
import { cx, holdStyles } from "../kernel";
import type { ShDensity, ShInputMode, ShSurface } from "../kernel";

export interface ShContextValue {
  /** The id of the closest provider root, or null outside any provider. */
  readonly pluginId: string | null;
  readonly ui: HostUiPort;
  readonly input: ShInputMode;
  /** The density of the closest provider that sets one; unset, the page's own applies. */
  readonly density?: ShDensity;
}

const EMPTY_UI: HostUiPort = Object.freeze({});
const DEFAULT_CONTEXT: ShContextValue = Object.freeze({
  pluginId: null,
  ui: EMPTY_UI,
  input: "gamepad",
});

const ShContext = createContext<ShContextValue>(DEFAULT_CONTEXT);
const IndentContext = createContext(0);

/** Host UI, plugin id and input mode of the closest `ShProvider`. */
export function useSh(): ShContextValue {
  return useContext(ShContext);
}

/** Current nesting level for rows (children of a toggle row are one level deeper). */
export function useShIndent(): number {
  return useContext(IndentContext);
}

/** Re-provides a context without adding DOM, for elements the host's modal stack renders. */
export function ShContextBridge(props: { value: ShContextValue; children?: ReactNode }) {
  return <ShContext.Provider value={props.value}>{props.children}</ShContext.Provider>;
}

/** Sets the row nesting level of its children. */
export function ShIndent(props: { level: number; children?: ReactNode }) {
  return <IndentContext.Provider value={props.level}>{props.children}</IndentContext.Provider>;
}

export interface ShProviderProps {
  /** Sets `data-sh-plugin` on the root; every library rule is scoped under it. */
  pluginId: string;
  /** The host's UI port, its `ui` map as it is; inherited from a parent when omitted. */
  ui?: HostUiPort;
  /** `pointer` enlarges hit targets to 44 px and enables hover. Inherited when omitted. */
  input?: ShInputMode;
  /** Row height and surface background. */
  surface?: ShSurface;
  /** Sets `data-sh-density`, which swaps the size tokens of everything inside: `compact` for the
   *  smaller sizes, `native` for the client's inside a compact page. Inherited when omitted; with
   *  none at all, the root takes the density of the element it sits in. */
  density?: ShDensity;
  /** CSS text held in the root's own document: one element per text, shared by the roots that pass
   *  it, removed with the last of them. */
  css?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

/** The plugin root: the library's rules are scoped under it, and its children read its port. */
export function ShProvider(props: ShProviderProps) {
  const parent = useContext(ShContext);
  const rootRef = useRef<HTMLDivElement>(null);
  const ui = props.ui ?? parent.ui;
  const input = props.input ?? parent.input;
  const density = props.density ?? parent.density;
  const value = useMemo<ShContextValue>(
    () => ({ pluginId: props.pluginId, ui, input, density }),
    [props.pluginId, ui, input, density],
  );

  useEffect(() => {
    const doc = rootRef.current?.ownerDocument;
    if (!props.css || !doc) return undefined;
    return holdStyles(doc, props.css);
  }, [props.css]);

  return (
    <ShContext.Provider value={value}>
      <IndentContext.Provider value={0}>
        <div
          ref={rootRef}
          className={cx("sh-root", props.className)}
          style={props.style}
          data-sh-plugin={props.pluginId}
          data-sh-surface={props.surface}
          data-sh-input={input}
          data-sh-density={density}
        >
          {props.children}
        </div>
      </IndentContext.Provider>
    </ShContext.Provider>
  );
}
