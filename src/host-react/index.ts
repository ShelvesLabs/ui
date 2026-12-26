// Stands in for `react` in a plugin's bundle: alias `react` to this entry, and call
// `bindHostReact` with the React the host gives the plugin, or `bindClientReact` with the client
// page's when the host gives none, first thing at boot.
import * as react from "./core";

export {
  Children,
  Component,
  Fragment,
  Profiler,
  PureComponent,
  StrictMode,
  Suspense,
  bindHostReact,
  cloneElement,
  createContext,
  createElement,
  createRef,
  forwardRef,
  isValidElement,
  lazy,
  memo,
  startTransition,
  use,
  useActionState,
  useCallback,
  useContext,
  useDebugValue,
  useDeferredValue,
  useEffect,
  useId,
  useImperativeHandle,
  useInsertionEffect,
  useLayoutEffect,
  useMemo,
  useOptimistic,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  version,
} from "./core";
export { bindClientReact, createHostRoot, createPortal } from "./dom";
export { createHostPlace } from "./place";
export type { ShHostPlace, ShHostPlaceOptions, ShPlaceAnswer } from "./place";
export { bindHostReactDom } from "./dom-binding";
export type { ShClientReact } from "./dom";
export type { ShReactDom, ShReactRoot } from "./dom-binding";

/** The same members as a namespace, for `import React from "react"`. */
export default react;
