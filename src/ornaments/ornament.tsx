import { useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";
import { cx } from "../kernel";
import type { ShSymbols } from "./read";
import { holdSymbols, symbolId } from "./sheet";

/** What every ornament is drawn from. */
export interface ShOrnamentSource {
  /** What `readShSymbols` answered; with null nothing is drawn. */
  symbols: ShSymbols | null | undefined;
}

/** A reference for an ornament's element, whose document holds the symbols while it is mounted. */
export function useSymbols<E extends Element>(symbols: ShSymbols | null | undefined) {
  const ref = useRef<E>(null);
  useLayoutEffect(() => {
    const doc = ref.current?.ownerDocument;
    return doc && symbols ? holdSymbols(doc, symbols) : undefined;
  }, [symbols]);
  return ref;
}

function Drawing(p: { symbols: ShSymbols; name: string; className?: string; corner?: string }) {
  const ref = useSymbols<SVGSVGElement>(p.symbols);
  return (
    <svg
      ref={ref}
      className={cx("sh-ornament", p.className)}
      data-sh-corner={p.corner}
      style={{ aspectRatio: String(p.symbols.ratios.get(p.name)) }}
      aria-hidden="true"
      focusable="false"
    >
      <use href={`#${symbolId(p.symbols, p.name)}`} />
    </svg>
  );
}

/** A corner of the box an ornament sits on. */
export type ShOrnamentCorner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

/** Props of {@link ShOrnament}. */
export interface ShOrnamentProps extends ShOrnamentSource {
  /** The symbol's id; one the symbols do not have draws nothing. */
  name: string;
  /** A free corner of the box; without one nothing is drawn. */
  corner?: ShOrnamentCorner;
  /** Added to the ornament, for a size of its own (`--sh-ornament-size`, its height). */
  className?: string;
}

/**
 * A symbol centered on a corner of the box around it, so at most a quarter of it is over what the
 * box shows. The box is the closest positioned element; it keeps its size, its content and its
 * pointer. Never a focus stop, and nothing for assistive technology.
 *
 * @example
 * ```tsx
 * <div style={{ position: "relative" }}>
 *   <Card />
 *   <ShOrnament symbols={symbols} name="ribbon" corner="top-right" />
 * </div>
 * ```
 */
export function ShOrnament(p: ShOrnamentProps) {
  if (!p.corner || !p.symbols?.ratios.has(p.name)) return null;
  return <Drawing symbols={p.symbols} name={p.name} corner={p.corner} className={p.className} />;
}

/** Props of {@link ShOrnamentLine}. */
export interface ShOrnamentLineProps extends ShOrnamentSource {
  /** The symbols' ids, in the order they are drawn; one the symbols do not have is left out. */
  names: readonly string[];
  /** How many times the names are drawn one after another, as far as there is room. @default 1 */
  repeat?: number;
  /** The line's text, which keeps its place and its size; the ornaments go after it. */
  children?: ReactNode;
  /** Added to the line. */
  className?: string;
}

function drawn({ symbols, names, repeat = 1 }: ShOrnamentLineProps) {
  if (!symbols) return null;
  const known = names.filter((name) => symbols.ratios.has(name));
  return Array.from({ length: known.length * repeat }, (_, at) => (
    <Drawing key={at} symbols={symbols} name={known[at % known.length]} />
  ));
}

/**
 * Ornaments in the room a line's text leaves, each drawn whole or not at all. With `children` it is
 * the content of a title (`ShQamHeader`, `ShPageShell`); without them, an item of a flex line, after
 * its text.
 *
 * @example
 * ```tsx
 * <ShQamHeader title={<ShOrnamentLine symbols={symbols} names={["lamp"]} repeat={3}>Weather</ShOrnamentLine>} />
 * ```
 */
export function ShOrnamentLine(p: ShOrnamentLineProps) {
  return (
    <span className={cx("sh-ornament-line", p.className)}>
      {p.children ? <span className="sh-ornament-line__text">{p.children}</span> : null}
      <span className="sh-ornament-line__room">
        <span className="sh-ornament-line__fit">{drawn(p)}</span>
      </span>
    </span>
  );
}
