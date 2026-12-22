import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { CSSProperties } from "react";
import type { HostUiPort, ShClientLook, ShClientLookSource } from "../host-port";

type Value = (look: ShClientLook) => string | undefined;

// The token each value of the client's look fills. Its sizes are left out, since the density
// gives the library's. A theme's highlight reaches only the pieces it paints in the client, the
// switch, the slider and the new badge; the accent of everything else stays the client's own.
const TOKENS: ReadonlyArray<readonly [string, Value]> = [
  ["--sh-slider-fill", (look) => look.accentImage ?? look.accent],
  ["--sh-new-badge-bg", (look) => look.accentImage ?? look.accent],
  ["--sh-text", (look) => look.text],
  ["--sh-text-dim", (look) => look.mutedText],
  ["--sh-font", (look) => look.fontFamily],
  ["--sh-row-panel", (look) => look.surface],
  ["--sh-corner", (look) => look.radius],
  ["--sh-button-bg", (look) => look.button?.background],
  ["--sh-button-text", (look) => look.button?.text],
  ["--sh-focus", (look) => look.button?.focusBackground],
  ["--sh-text-on-focus", (look) => look.button?.focusText],
  ["--sh-switch-off", (look) => look.toggle?.track],
  ["--sh-switch-on", (look) => look.toggle?.fillImage ?? look.toggle?.fill],
  ["--sh-switch-knob", (look) => look.toggle?.thumb],
  ["--sh-switch-knob-on", (look) => look.toggle?.thumbOn],
  ["--sh-card-focus", (look) => look.focus?.rowBackground],
  ["--sh-focus-text", (look) => look.focus?.text],
  ["--sh-focus-text-dim", (look) => look.focus?.mutedText],
  ["--sh-focus-track", (look) => look.focus?.track],
  ["--sh-focus-ring", (look) => look.focus?.ring],
  ["--sh-focus-knob-border", (look) => look.focus?.thumbBorder],
];

/** The tokens a look fills, as a root's style; what it leaves out, or is no text, is not set. */
export function lookTokens(look: ShClientLook | undefined): CSSProperties | undefined {
  if (!look) return undefined;
  const tokens: Record<string, string> = {};
  for (const [name, value] of TOKENS) {
    const text = value(look);
    if (typeof text === "string" && text !== "") tokens[name] = text;
  }
  return tokens;
}

// A source that throws, or answers no object, reads as no look.
function readFrom(source: ShClientLookSource): ShClientLook | undefined {
  try {
    const look = source.read();
    return typeof look === "object" && look !== null ? look : undefined;
  } catch {
    return undefined;
  }
}

// One look per source for the roots that follow it, read when the first of them draws and
// dropped when the last one goes, so a root drawn later reads it again.
interface Followed {
  look: ShClientLook | undefined;
  roots: number;
}

const followed = new WeakMap<ShClientLookSource, Followed>();

function entryOf(source: ShClientLookSource): Followed {
  let entry = followed.get(source);
  if (!entry) {
    entry = { look: readFrom(source), roots: 0 };
    followed.set(source, entry);
  }
  return entry;
}

function subscribeTo(source: ShClientLookSource, heard: (look: ShClientLook) => void) {
  try {
    return source.subscribe(heard);
  } catch {
    return undefined;
  }
}

function follow(source: ShClientLookSource, changed: () => void): () => void {
  const entry = entryOf(source);
  entry.roots += 1;
  const stop = subscribeTo(source, (look) => {
    entry.look = look;
    changed();
  });
  return () => {
    entry.roots -= 1;
    if (entry.roots === 0) followed.delete(source);
    stop?.();
  };
}

const noop = () => {};

/** The tokens the port's client look fills now, followed while the caller is drawn. */
export function useClientLook(ui: HostUiPort): CSSProperties | undefined {
  const source = ui.clientLook;
  const subscribe = useCallback(
    (changed: () => void) => (source ? follow(source, changed) : noop),
    [source],
  );
  const read = () => (source ? entryOf(source).look : undefined);
  const look = useSyncExternalStore(subscribe, read, read);
  return useMemo(() => lookTokens(look), [look]);
}

/** A root's style: the client's look under the style the caller gives the root. */
export const withLook = (
  tokens: CSSProperties | undefined,
  style: CSSProperties | undefined,
): CSSProperties | undefined => (tokens ? { ...tokens, ...style } : style);
