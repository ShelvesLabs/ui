import { useSyncExternalStore } from "react";
import { ShCollapsible } from "./collapsible";
import type { ShCollapsibleProps } from "./collapsible";

/** Which sections are open, by id, and the way to change it. */
export interface ShSectionMemory {
  /** What the user last chose for the section; undefined while they never opened or closed it. */
  isOpen(id: string): boolean | undefined;
  /** Keeps the user's choice. */
  keep(id: string, open: boolean): void;
  /** Calls the listener after any section's state changed; answers the unsubscribe call. */
  subscribe(listener: () => void): () => void;
}

/** Where a {@link ShSectionMemory} keeps what it holds: the plugin's storage on the device, its
 *  settings, or anything else that reads and writes a value by key. */
export interface ShMemoryPlace {
  /** The value kept under the key, or undefined; it may come later. */
  get(key: string): unknown;
  /** Keeps the value under the key; a promise it answers may fail. */
  set(key: string, value: unknown): unknown;
}

/** Options of {@link createShSectionMemory}. */
export interface ShSectionMemoryOptions {
  /** The key in the place; `sections` by default. @default "sections" */
  key?: string;
  /** Called with what a read or a write failed with; what it throws is dropped, and the memory
   *  goes on. */
  onError?: (error: unknown) => void;
}

type Open = Readonly<Record<string, boolean>>;

function openOf(value: unknown): Open {
  if (typeof value !== "object" || value === null) return {};
  return Object.fromEntries(Object.entries(value).filter(([, open]) => typeof open === "boolean"));
}

type Tell = (error: unknown) => void;

// A caller's `onError` that throws never stops the memory.
function quietly(onError: Tell): Tell {
  return (error) => {
    try {
      onError(error);
    } catch {
      // Dropped: there is nobody left to tell.
    }
  };
}

function write(onError: Tell, set: () => unknown) {
  try {
    const answer = set();
    if (answer instanceof Promise) answer.catch(onError);
  } catch (error) {
    onError(error);
  }
}

// Reads the place and merges what it held under the choices already made; answers whether the
// read worked.
function reader(
  place: ShMemoryPlace | undefined,
  key: string,
  onError: Tell,
  merge: (kept: unknown) => void,
) {
  return () =>
    Promise.resolve()
      .then(() => place?.get(key))
      .then(
        (kept) => {
          merge(kept);
          return true;
        },
        (error) => {
          onError(error);
          return false;
        },
      );
}

/**
 * Which sections are open, read once from `place` and written to it on each change; without a
 * place they last until the plugin stops. A change made before the read arrives wins over what was
 * kept, and is written with it once the read is done. After a failed read nothing is written: the
 * next change reads again, and writes once a read works.
 *
 * @example
 * ```ts
 * const sections = createShSectionMemory({
 *   get: (key) => storage.read(key),
 *   set: (key, value) => storage.write(key, value),
 * });
 * ```
 */
export function createShSectionMemory(
  place?: ShMemoryPlace,
  options: ShSectionMemoryOptions = {},
): ShSectionMemory {
  const key = options.key ?? "sections";
  const onError = quietly(options.onError ?? (() => undefined));
  const listeners = new Set<() => void>();
  let open: Open = {};
  const change = (next: Open) => {
    open = next;
    for (const listener of listeners) listener();
  };
  const load = reader(place, key, onError, (kept) => change({ ...openOf(kept), ...open }));
  let read = load();
  const save = (ok: boolean) => ok && write(onError, () => place?.set(key, open));
  return {
    isOpen: (id) => open[id],
    keep(id, isOpen) {
      change({ ...open, [id]: isOpen });
      // Writes only after a read that worked, so it never drops what other sections kept.
      read = read.then((ok) => ok || load());
      read.then(save);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Props of {@link ShKeptSection}: a collapsible section's, with its id and memory. */
export interface ShKeptSectionProps extends Omit<ShCollapsibleProps, "open"> {
  /** The section's id in the memory; stable across versions of the plugin. */
  id: string;
  /** Where the section's state is kept; `keep(id, true)` opens it from outside, as a search that
   *  reaches one of its rows does. */
  memory: ShSectionMemory;
}

/**
 * A collapsible section that opens as the user last left it, kept by id in a
 * {@link ShSectionMemory}; until the user chooses, it opens as `defaultOpen` says.
 *
 * @example
 * ```tsx
 * <ShKeptSection id="tools" memory={sections} title="Tools" defaultOpen={false}>
 *   …
 * </ShKeptSection>
 * ```
 */
export function ShKeptSection(p: ShKeptSectionProps) {
  const { id, memory, onToggle, ...section } = p;
  const read = () => memory.isOpen(id);
  const kept = useSyncExternalStore(memory.subscribe, read, read);
  const toggle = (next: boolean) => {
    memory.keep(id, next);
    onToggle?.(next);
  };
  return (
    <ShCollapsible {...section} open={kept ?? section.defaultOpen ?? true} onToggle={toggle} />
  );
}
