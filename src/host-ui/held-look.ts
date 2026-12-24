import type { ShClientLookSource } from "../host-port";

/** A look source {@link holdClientLook} gives, and its end. */
export interface HeldClientLook {
  /** The source to put on the port. */
  readonly source: ShClientLookSource;
  /** Ends every subscription made through the source; a later one follows nothing. */
  stop(): void;
}

/**
 * A look source over `look` whose subscriptions all end with one call, those of a root left on
 * screen too. Ports that share one look take the same source, so their roots read it once.
 */
export function holdClientLook(look: ShClientLookSource): HeldClientLook {
  const stops = new Set<() => void>();
  let stopped = false;
  return {
    source: {
      read: () => look.read(),
      subscribe(listener) {
        const end = stopped ? undefined : look.subscribe(listener);
        const stop = () => {
          if (stops.delete(stop)) end?.();
        };
        stops.add(stop);
        return stop;
      },
    },
    stop() {
      stopped = true;
      for (const stop of [...stops]) stop();
    },
  };
}
