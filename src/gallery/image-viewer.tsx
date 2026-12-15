import { useState } from "react";
import type { Ref } from "react";
import { ShFocusable } from "../focus";
import type { ShDirection } from "../focus";

/** Props of {@link ShImageViewer}. */
export interface ShImageViewerProps {
  /** The image's address. */
  src: string;
  /** What the image shows, for assistive technology. */
  label: string;
  /** How far A zooms in; 2 by default. @default 2 */
  zoom?: number;
  /** Footer texts for A while the image fits and while it is zoomed in. */
  zoomLabel?: string;
  /** Footer text of A while the image is zoomed in, which fits it again. */
  fitLabel?: string;
  /** B: close the viewer. */
  onCancel?: () => void;
  /** Receives the viewer's root element. */
  elementRef?: Ref<HTMLElement>;
}

interface View {
  zoomed: boolean;
  x: number;
  y: number;
}

const FIT: View = { zoomed: false, x: 0, y: 0 };
// A press pans a tenth of the image.
const STEP = 0.1;
const MOVES: Record<ShDirection, readonly [number, number]> = {
  left: [-1, 0],
  right: [1, 0],
  up: [0, -1],
  down: [0, 1],
};

// Zoomed in, the D-pad looks further the way it points, until the image's edge meets the place's;
// there, or while the image fits, the press goes on.
function panner(view: View, zoom: number, setView: (view: View) => void) {
  const limit = (zoom - 1) / (2 * zoom);
  const hold = (n: number) => Math.round(Math.min(limit, Math.max(-limit, n)) * 1000) / 1000;
  return (dir: ShDirection) => {
    const [dx, dy] = MOVES[dir];
    const next = { zoomed: true, x: hold(view.x - dx * STEP), y: hold(view.y - dy * STEP) };
    if (!view.zoomed || (next.x === view.x && next.y === view.y)) return false;
    setView(next);
    return true;
  };
}

/** An image as large as its place allows: A or a click zooms in and back to fit, and the D-pad
 *  pans while it is zoomed in. */
export function ShImageViewer(p: ShImageViewerProps) {
  const [view, setView] = useState(FIT);
  const zoom = p.zoom ?? 2;
  const transform = view.zoomed
    ? `scale(${zoom}) translate(${view.x * 100}%, ${view.y * 100}%)`
    : undefined;
  return (
    <ShFocusable
      className="sh-image-viewer"
      role="group"
      data-sh-zoomed={view.zoomed ? "true" : undefined}
      onActivate={() => setView(view.zoomed ? FIT : { ...FIT, zoomed: true })}
      onDirection={panner(view, zoom, setView)}
      onCancel={p.onCancel}
      okLabel={view.zoomed ? p.fitLabel : p.zoomLabel}
      elementRef={p.elementRef}
    >
      <img
        className="sh-image-viewer__image"
        src={p.src}
        alt={p.label}
        draggable={false}
        style={{ transform }}
      />
    </ShFocusable>
  );
}
