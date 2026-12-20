import {
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import type { CSSProperties, ReactNode } from "react";
import type { HostUiPort } from "../host-port";
import { cx, holdStyles } from "../kernel";
import type { ShDensity, ShInputMode, ShLook, ShSurface } from "../kernel";
import { useClientLook, withLook } from "./client-look";
import { IndentContext, ShContext } from "./context";
import { RootElement } from "./kept-focus";
import { PortRevision, usePortRevision } from "./port-notices";
import { forcedLookOf } from "./look";
import type { ShContextValue } from "./context";

/** Whether the element is a root the library draws, a provider's or a dialog's. */
export const isShRoot = (element: Element): boolean => element.hasAttribute("data-sh-plugin");

/** Props of {@link ShProvider}. */
export interface ShProviderProps {
  /** Sets `data-sh-plugin` on the root; every library rule is scoped under it. */
  pluginId: string;
  /** The host's UI port, its `ui` map as it is; inherited from a parent when omitted. */
  ui?: HostUiPort;
  /** `pointer` enlarges hit targets to 44 px and enables hover. Inherited when omitted. */
  input?: ShInputMode;
  /** Row height and surface background; `strip` for an icon in a tab the plugin draws itself. */
  surface?: ShSurface;
  /** Sets `data-sh-density`, which swaps the size tokens of everything inside: `compact` for the
   *  smaller sizes, `native` for the client's inside a compact page. Inherited when omitted; with
   *  none at all, the root takes the density of the element it sits in. */
  density?: ShDensity;
  /** Sets `data-sh-look`: `own` draws the pieces as the organization's mockups do, `client` brings
   *  the client's look back inside it. Inherited when omitted; with none, the client's. A look the
   *  host forces through the port wins over it. */
  look?: ShLook;
  /** CSS text held in the root's own document: one element per text, shared by the roots that pass
   *  it, removed with the last of them. Inherited when omitted, also by the dialogs it opens. */
  css?: string;
  /** Added to the root element. */
  className?: string;
  /** Inline style of the root element; over the tokens the port's client look fills there. */
  style?: CSSProperties;
  /** The plugin's panel, drawn inside the root. */
  children?: ReactNode;
}

const noop = () => {};

// The look the host forces through the port, followed in place.
function useForcedLook(ui: HostUiPort): ShLook | null {
  const member = ui.look;
  const subscribe = useCallback(
    (changed: () => void) => {
      try {
        return member?.onChange(changed) ?? noop;
      } catch {
        return noop;
      }
    },
    [member],
  );
  const read = () => forcedLookOf(ui);
  return useSyncExternalStore(subscribe, read, read);
}

/** A reference for a root's element: `css` is held in the element's document before that document
 *  first draws it, since without the rules a hidden label shows as text. */
export function useHeldStyles(css: string | undefined) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const doc = ref.current?.ownerDocument;
    if (!css || !doc) return undefined;
    return holdStyles(doc, css);
  }, [css]);
  return ref;
}

/** The plugin root: the library's rules are scoped under it, and its children read its port. */
export function ShProvider(props: ShProviderProps) {
  const parent = useContext(ShContext);
  const ui = props.ui ?? parent.ui;
  const input = props.input ?? parent.input;
  const density = props.density ?? parent.density;
  const css = props.css ?? parent.css;
  const forced = useForcedLook(ui);
  const look = forced ?? props.look ?? parent.look;
  const rootRef = useHeldStyles(css);
  const tokens = useClientLook(ui);
  const revision = usePortRevision(ui);
  const value = useMemo<ShContextValue>(
    () => ({
      pluginId: props.pluginId,
      ui,
      input,
      density,
      css,
      look,
      lookForced: forced !== null,
    }),
    [props.pluginId, ui, input, density, css, look, forced],
  );

  return (
    <ShContext.Provider value={value}>
      <IndentContext.Provider value={0}>
        <div
          ref={rootRef}
          className={cx("sh-root", props.className)}
          style={withLook(tokens, props.style)}
          data-sh-plugin={props.pluginId}
          data-sh-surface={props.surface}
          data-sh-input={input}
          data-sh-density={density}
          data-sh-look={look}
          data-sh-look-forced={forced}
        >
          <RootElement.Provider value={rootRef}>
            <PortRevision.Provider value={revision}>{props.children}</PortRevision.Provider>
          </RootElement.Provider>
        </div>
      </IndentContext.Provider>
    </ShContext.Provider>
  );
}
