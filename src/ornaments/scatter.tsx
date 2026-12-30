import type { ShOrnamentSource } from "./ornament";
import { useSymbols } from "./ornament";
import type { ShSymbols } from "./read";
import { symbolId } from "./sheet";

/** Where a shape of {@link ShScatter} is, in shares of the box. */
export interface ShScatterPlace {
  /** The shape's left edge, 0 at the box's left and 1 at its right. */
  readonly x: number;
  /** The shape's top edge, 0 at the box's top and 1 at its foot. */
  readonly y: number;
  /** Its size, a share of `--sh-scatter-size`. @default 1 */
  readonly size?: number;
}

/** Props of {@link ShScatter}. */
export interface ShScatterProps extends ShOrnamentSource {
  /** The symbols' ids, taken in turn; one the symbols do not have is left out. */
  names: readonly string[];
  /** How many shapes, 60 at most. @default 40 */
  count?: number;
  /** The shapes' places, instead of the fixed ones `count` spreads over the box. */
  places?: readonly ShScatterPlace[];
}

const MOST = 60;

const share = (value: number) => value % 1;

// Multiples of three irrational numbers spread evenly with no pattern to see, and each shape has the
// same place in every draw and in every box.
const placeOf = (at: number): ShScatterPlace => ({
  x: share(0.5 + at * 0.7548777),
  y: share(0.5 + at * 0.5698403),
  size: 0.4 + 0.6 * share(at * 0.6180339),
});

const spread = (count: number) =>
  Array.from({ length: Math.min(count, MOST) }, (_, i) => placeOf(i));

const percent = (part: number) => `${Math.round(part * 10000) / 100}%`;

const em = (size = 1) => `${Math.round(size * 100) / 100}em`;

function Shapes(p: { symbols: ShSymbols; names: string[]; places: readonly ShScatterPlace[] }) {
  const ref = useSymbols<SVGSVGElement>(p.symbols);
  return (
    <svg ref={ref} className="sh-scatter" aria-hidden="true" focusable="false">
      {p.places.map(({ x, y, size }, at) => (
        <use
          key={at}
          href={`#${symbolId(p.symbols, p.names[at % p.names.length])}`}
          x={percent(x)}
          y={percent(y)}
          width={em(size)}
          height={em(size)}
        />
      ))}
    </svg>
  );
}

/**
 * Up to 60 small symbols behind what a box holds, still: always in the same places, with no timer
 * and no motion. The box is the closest positioned element, with a stacking context of its own;
 * the shapes are cut at its edges and add no scrolling. `--sh-scatter-top` (`60%`) keeps them to
 * the foot of the box and `--sh-scatter-size` is the size of the largest.
 *
 * @example
 * ```tsx
 * <div style={{ position: "relative", isolation: "isolate" }}>
 *   <ShScatter symbols={symbols} names={["leaf"]} count={30} />
 *   <Shelves />
 * </div>
 * ```
 */
export function ShScatter({ symbols, names, count = 40, places }: ShScatterProps) {
  const known = names.filter((name) => symbols?.ratios.has(name));
  if (!symbols || known.length === 0) return null;
  const at = places ? places.slice(0, MOST) : spread(count);
  return <Shapes symbols={symbols} names={known} places={at} />;
}
