import { Fragment } from "react";
import { BUTTON_MARKS } from "../kernel";
import type { ShMarkButton } from "../kernel";

/** Props of {@link ShButtonMark}. */
export interface ShButtonMarkProps {
  /** Which controller button to draw. */
  button: ShMarkButton;
  /** Accessible name; without it the mark is hidden, as the text beside it says it. */
  label?: string;
}

/** A controller button's mark: the library's own outline drawing, in the current color. */
export function ShButtonMark(p: ShButtonMarkProps) {
  const [width, path] = BUTTON_MARKS[p.button];
  return (
    <svg
      className="sh-mark"
      viewBox={`0 0 ${width} 24`}
      role={p.label ? "img" : undefined}
      aria-label={p.label}
      aria-hidden={p.label ? undefined : "true"}
      focusable="false"
    >
      <path d={path} />
    </svg>
  );
}

/** A keyboard key with the caller's text. */
export function ShKey(p: {
  /** The key's name as printed on it ("Esc"). */
  children: string;
}) {
  return <kbd className="sh-key">{p.children}</kbd>;
}

/** One part of a combination: a controller button or a keyboard key, pressed twice in a row when
 *  `twice` says so. */
export type ShComboKey = (
  | {
      /** A controller button. */
      button: ShMarkButton;
    }
  | {
      /** A keyboard key's name ("Ctrl"). */
      key: string;
    }
) & {
  /** Pressed twice in a row. */
  twice?: boolean;
};

function ComboPart(p: { part: ShComboKey }) {
  const { part } = p;
  return (
    <>
      {"button" in part ? <ShButtonMark button={part.button} /> : <ShKey>{part.key}</ShKey>}
      {part.twice ? <span className="sh-key-combo__twice">×2</span> : null}
    </>
  );
}

/** Props of {@link ShKeyCombo}. */
export interface ShKeyComboProps {
  /** The parts in press order; each is a key or a controller button, and may repeat (`twice`). */
  keys: ReadonlyArray<ShComboKey>;
  /** The name of the whole ("Steam and A"); without it the combination is hidden. */
  label?: string;
}

/** Keys and button marks in order with a plus between them, on their own or inside a sentence. */
export function ShKeyCombo(p: ShKeyComboProps) {
  return (
    <span
      className="sh-key-combo"
      role={p.label ? "img" : undefined}
      aria-label={p.label}
      aria-hidden={p.label ? undefined : "true"}
    >
      {p.keys.map((part, at) => (
        // The parts of a combination never move, so their place is their key.
        <Fragment key={at}>
          {at > 0 ? <span className="sh-key-combo__plus" /> : null}
          <ComboPart part={part} />
        </Fragment>
      ))}
    </span>
  );
}
