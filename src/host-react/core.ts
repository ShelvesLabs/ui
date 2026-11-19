// The stand-in behind the `host-react` entries: every call goes to the React the host gives the
// plugin at boot. A module builds contexts, memoized components and constant elements while it is
// evaluated, before any React is known, so each of those is made on the host's React at its
// first use.

type HostReact = Record<string, unknown> & {
  createElement(type: unknown, ...rest: unknown[]): unknown;
};
type JsxRuntime = Record<string, unknown> & {
  jsx(type: unknown, props: unknown, key?: unknown): unknown;
};

const LATER = Symbol("later");
const DESCRIBED = Symbol("described");

// A value of the host's React that a module asked for before the binding: a call to make later,
// a member to read later, or a part of another placeholder.
interface Later {
  readonly [LATER]: "call" | "member" | "part";
  readonly name: string;
  readonly args: readonly unknown[];
}

type Factory = "createElement" | "jsx" | "jsxs";

// An element asked for before the binding, with the factory and the arguments it was asked with.
interface Described {
  readonly [DESCRIBED]: Factory;
  readonly args: readonly unknown[];
}

interface Binding {
  readonly React: HostReact;
  readonly jsx: JsxRuntime | null;
  readonly made: WeakMap<object, unknown>;
}

let bound: Binding | null = null;
// Whether any element was described, so the props of later elements are searched for one.
let describedAny = false;

// The parent of the class bases until a React is bound.
class Unbound {}

export class Component extends Unbound {}
export class PureComponent extends Unbound {}

export let version = "";

function reparent(base: object, parent: unknown): void {
  const real = (typeof parent === "function" ? parent : Unbound) as { prototype: object };
  Object.setPrototypeOf(base, real);
  Object.setPrototypeOf((base as { prototype: object }).prototype, real.prototype);
}

/**
 * Binds the React the host gives the plugin, and its JSX runtime when the host has one; call it
 * first thing at boot.
 */
export function bindHostReact(react: unknown, jsx?: unknown): void {
  const React = react && typeof react === "object" ? (react as HostReact) : null;
  bound = React && {
    React,
    jsx: jsx && typeof jsx === "object" ? (jsx as JsxRuntime) : null,
    made: new WeakMap(),
  };
  // A class declared while its module was evaluated extends these bases; `super` and the
  // prototype chain reach React's own classes from the binding on.
  reparent(Component, React?.Component);
  reparent(PureComponent, React?.PureComponent);
  version = typeof React?.version === "string" ? React.version : "";
}

function current(): Binding {
  if (bound === null)
    throw new Error("the host's React is not bound: call bindHostReact(host.React) at boot");
  return bound;
}

function member(name: string): unknown {
  const value = current().React[name];
  if (value === undefined) throw new Error(`the host's React has no ${name}`);
  return value;
}

const call =
  (name: string) =>
  (...args: unknown[]): unknown =>
    (member(name) as (...a: unknown[]) => unknown)(...args);

const isLater = (value: unknown): value is Later =>
  typeof value === "object" && value !== null && LATER in value;

const isDescribed = (value: unknown): value is Described =>
  typeof value === "object" && value !== null && DESCRIBED in value;

function make(later: Later): unknown {
  if (later[LATER] === "member") return member(later.name);
  if (later[LATER] === "part")
    return (hostValue(later.args[0]) as Record<string, unknown>)[later.name];
  return call(later.name)(...later.args.map(hostValue));
}

// The host React's own value for a placeholder made before the binding; any other value as is.
function hostValue(value: unknown): unknown {
  if (!isLater(value)) return value;
  const { made } = current();
  let real = made.get(value);
  if (real === undefined) {
    real = make(value);
    made.set(value, real);
  }
  return real;
}

// Before the binding a call is kept for later; after it, it goes straight to the host's React.
const builder =
  (name: string, parts: readonly string[] = []) =>
  (...args: unknown[]): unknown => {
    if (bound !== null) return call(name)(...args.map(hostValue));
    const later: Record<PropertyKey, unknown> = { [LATER]: "call", name, args };
    for (const part of parts) later[part] = { [LATER]: "part", name: part, args: [later] };
    return later;
  };

function element(described: Described): unknown {
  const { made } = current();
  let real = made.get(described);
  if (real === undefined) {
    real = FACTORIES[described[DESCRIBED]](...described.args);
    made.set(described, real);
  }
  return real;
}

// Answers the same value when there is nothing to make, so props are copied only when needed.
function ready(value: unknown): unknown {
  if (isDescribed(value)) return element(value);
  if (Array.isArray(value) && value.some((item) => isDescribed(item) || Array.isArray(item)))
    return value.map(ready);
  return value;
}

function readyProps(props: unknown): unknown {
  if (!describedAny || props === null || typeof props !== "object") return props;
  const given = props as Record<string, unknown>;
  let copy: Record<string, unknown> | null = null;
  for (const name in given) {
    const next = ready(given[name]);
    if (next !== given[name]) (copy ??= { ...given })[name] = next;
  }
  return copy ?? props;
}

function jsxElement(kind: "jsx" | "jsxs", type: unknown, props: unknown, key?: unknown): unknown {
  const { React, jsx } = current();
  const factory = jsx?.[kind] ?? jsx?.jsx;
  if (typeof factory === "function")
    return (factory as JsxRuntime["jsx"])(hostValue(type), readyProps(props), key);
  // Without a JSX runtime the element factory serves, the children as its own arguments.
  const { children, ...rest } = (readyProps(props) ?? {}) as { children?: unknown };
  const withKey = key === undefined ? rest : { ...rest, key };
  return Array.isArray(children)
    ? React.createElement(hostValue(type), withKey, ...children)
    : React.createElement(hostValue(type), withKey, children);
}

const FACTORIES: Record<Factory, (...args: unknown[]) => unknown> = {
  createElement: (type, props, ...children) =>
    current().React.createElement(hostValue(type), readyProps(props), ...children.map(ready)),
  jsx: (type, props, key) => jsxElement("jsx", type, props, key),
  jsxs: (type, props, key) => jsxElement("jsxs", type, props, key),
};

const factory =
  (name: Factory) =>
  (...args: unknown[]): unknown => {
    if (bound !== null) return FACTORIES[name](...args);
    describedAny = true;
    return { [DESCRIBED]: name, args };
  };

export const createElement = factory("createElement");
export const jsx = factory("jsx");
export const jsxs = factory("jsxs");

const later = (name: string): unknown => ({ [LATER]: "member", name, args: [] });

export const Fragment: symbol = Symbol.for("react.fragment");
export const Suspense = later("Suspense");
export const StrictMode = later("StrictMode");
export const Profiler = later("Profiler");

export const cloneElement = (given: unknown, props?: unknown, ...children: unknown[]): unknown =>
  call("cloneElement")(ready(given), readyProps(props), ...children.map(ready));
export const isValidElement = call("isValidElement");
export const createRef = (): { current: unknown } => ({ current: null });

export const createContext = builder("createContext", ["Provider", "Consumer"]);
export const memo = builder("memo");
export const forwardRef = builder("forwardRef");
export const lazy = builder("lazy");

const childrenCall =
  (name: string) =>
  (...args: unknown[]): unknown =>
    (member("Children") as Record<string, (...a: unknown[]) => unknown>)[name](...args);

export const Children = {
  map: childrenCall("map"),
  forEach: childrenCall("forEach"),
  count: childrenCall("count"),
  toArray: childrenCall("toArray"),
  only: childrenCall("only"),
};

export const use = (usable: unknown): unknown => call("use")(hostValue(usable));
export const useContext = (context: unknown): unknown => call("useContext")(hostValue(context));
export const useActionState = call("useActionState");
export const useCallback = call("useCallback");
export const useDebugValue = call("useDebugValue");
export const useDeferredValue = call("useDeferredValue");
export const useEffect = call("useEffect");
export const useId = call("useId");
export const useImperativeHandle = call("useImperativeHandle");
export const useInsertionEffect = call("useInsertionEffect");
export const useLayoutEffect = call("useLayoutEffect");
export const useMemo = call("useMemo");
export const useOptimistic = call("useOptimistic");
export const useReducer = call("useReducer");
export const useRef = call("useRef");
export const useState = call("useState");
export const useSyncExternalStore = call("useSyncExternalStore");
export const useTransition = call("useTransition");
export const startTransition = call("startTransition");
