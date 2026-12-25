import { createContext, useContext, useEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";

/** Id of the tab `dir` steps away from `active`, wrapping around (for L1/R1). */
export function nextTabId<T extends string>(
  tabs: ReadonlyArray<{ id: T }>,
  active: T,
  dir: -1 | 1,
): T | undefined {
  if (tabs.length === 0) return undefined;
  const index = tabs.findIndex((t) => t.id === active);
  const from = index < 0 ? 0 : index;
  return tabs[(from + dir + tabs.length) % tabs.length].id;
}

type Step = (dir: -1 | 1) => boolean;
type Slot = RefObject<Step | null>;

const TabStepContext = /* @__PURE__ */ createContext<Slot | null>(null);

/**
 * An area whose tab strip L1 and R1 switch wherever focus is inside it, as in the client's
 * Library. `step` runs the strip drawn last inside the `TabArea` given `slot`, and reports false
 * when there is none.
 */
export function useTabArea() {
  const slot = useRef<Step | null>(null);
  const step = (dir: -1 | 1) => slot.current?.(dir) ?? false;
  return { slot, step };
}

export function TabArea(props: { slot: Slot; children?: ReactNode }) {
  return <TabStepContext.Provider value={props.slot}>{props.children}</TabStepContext.Provider>;
}

/** Hands the strip's switch to the area around it; a strip outside any area hands nothing. */
export function useTabStep<T extends string>(
  tabs: ReadonlyArray<{ id: T }>,
  active: T,
  onChange: (id: T) => void,
) {
  const slotRef = useContext(TabStepContext);
  useEffect(() => {
    if (!slotRef) return undefined;
    const step: Step = (dir) => {
      const id = nextTabId(tabs, active, dir);
      if (id === undefined || id === active) return false;
      onChange(id);
      return true;
    };
    slotRef.current = step;
    return () => {
      if (slotRef.current === step) slotRef.current = null;
    };
  });
}
