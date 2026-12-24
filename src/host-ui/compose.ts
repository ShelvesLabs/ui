import type { HostUiPort, ShClientLookSource } from "../host-port";
import { memberOf } from "../provider/member-of";

type Family = Exclude<
  keyof HostUiPort,
  | "keyboard"
  | "look"
  | "clientLook"
  | "revisions"
  | "reportFailure"
  | "reportFallback"
  | "subscribe"
>;

/** The path of a client member on the port, its family and its name: `controls.ToggleRow`. */
export type HostUiMember = {
  [F in Family]: `${F}.${keyof NonNullable<HostUiPort[F]> & string}`;
}[Family];

/** A place that holds client members for {@link composeHostUi}, which may change over time. */
export interface HostUiSource {
  /** What the source holds now. A member must stay the same value while the piece is the same: a
   *  component wrapped anew at each call is another one to React, which mounts it again and loses
   *  what it held, the focus too. */
  current(): HostUiPort | undefined;
  /** Calls `listener` after what `current` answers changed; answers the call that stops it. Without
   *  it the first answer for each member stands. */
  subscribe?(listener: () => void): () => void;
}

/** What {@link composeHostUi} puts on the port beside the sources' members. */
export interface ComposeHostUiOptions {
  /** The members the port has; a source's others never reach it, and are never read. */
  readonly members: readonly HostUiMember[];
  /** The on-screen keyboard, put on the port as it is. */
  readonly keyboard?: HostUiPort["keyboard"];
  /** The client's look, put on the port as it is. */
  readonly clientLook?: ShClientLookSource;
  /** Hears once of each member put aside because it threw while it was drawn. */
  readonly onFailure?: (path: string, detail: string) => void;
}

/** The port {@link composeHostUi} makes, and its end. */
export interface ComposedHostUi {
  /** The port, the same object while its members change. */
  readonly port: HostUiPort;
  /** Stops following the sources and lets the port's listeners go; the port still answers. */
  stop(): void;
}

// A source that throws has no member: a piece reads the port outside its error boundary.
function heldBy(source: HostUiSource, path: string): unknown {
  try {
    const ui = source.current();
    return ui && memberOf(ui, path);
  } catch {
    return undefined;
  }
}

function firstHeld(sources: readonly HostUiSource[], path: string): unknown {
  for (const source of sources) {
    const member = heldBy(source, path);
    if (member) return member;
  }
  return undefined;
}

function createNotices() {
  const listeners = new Set<() => void>();
  return {
    tell() {
      for (const listener of [...listeners]) if (listeners.has(listener)) listener();
    },
    subscribe(listener: () => void) {
      const own = () => listener();
      listeners.add(own);
      return () => {
        listeners.delete(own);
      };
    },
    clear: () => listeners.clear(),
  };
}

// The families of `members`, each member read through `read` when it is asked for.
function familiesOf(members: readonly HostUiMember[], read: (path: string) => unknown) {
  const families: Record<string, object> = {};
  for (const path of members) {
    const [family, name] = path.split(".");
    families[family] ??= {};
    Object.defineProperty(families[family], name, { enumerable: true, get: () => read(path) });
  }
  return families;
}

/**
 * Makes a port from sources in order: each member is the one of the first source that has it.
 * Nothing is read until a piece asks for a member, and the answer stands until a source tells of a
 * change, so a later source is asked only for what the ones before it lack.
 *
 * @example
 * ```tsx
 * const { port, stop } = composeHostUi([client, spare], {
 *   members: ["focus.FocusTarget", "controls.ToggleRow"],
 *   onFailure: (path, detail) => log.warn(`${path}: ${detail}`),
 * });
 * root.render(<ShProvider pluginId="weather" ui={port}>…</ShProvider>);
 * ```
 */
export function composeHostUi(
  sources: readonly HostUiSource[],
  options: ComposeHostUiOptions,
): ComposedHostUi {
  const { members, keyboard, clientLook, onFailure } = options;
  const answers = new Map<string, unknown>();
  const usable = new Set<string>(members);
  const { tell, subscribe, clear } = createNotices();

  const read = (path: string) => {
    if (!usable.has(path)) return undefined;
    if (!answers.has(path)) answers.set(path, firstHeld(sources, path));
    return answers.get(path);
  };
  const changed = () => {
    answers.clear();
    tell();
  };
  const reportFailure = (path: string, detail: string) => {
    if (!usable.delete(path)) return;
    onFailure?.(path, detail);
    tell();
  };

  const port: HostUiPort = {
    ...familiesOf(members, read),
    keyboard,
    clientLook,
    subscribe,
    reportFailure,
  };
  const stops = sources.map((source) => source.subscribe?.(changed));
  return {
    port,
    stop() {
      for (const stop of stops) stop?.();
      clear();
    },
  };
}
