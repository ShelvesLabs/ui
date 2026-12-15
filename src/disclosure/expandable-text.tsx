import { useId, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { useOverflows } from "../code/code-block";
import { ShFocusable } from "../focus";

/** Props of {@link ShExpandableText}. */
export interface ShExpandableTextProps {
  /** The text; the button shows only when it runs past `lines`. */
  children: ReactNode;
  /** The lines shown while it is closed; 3 by default. @default 3 */
  lines?: number;
  /** The button's label while closed and while open. */
  moreLabel: string;
  /** The button's label while the text is open. */
  lessLabel: string;
}

function Toggle(p: {
  open: boolean;
  controls: string;
  onToggle: () => void;
  texts: ShExpandableTextProps;
}) {
  return (
    <ShFocusable
      as="button"
      className="sh-expandable__toggle"
      aria-expanded={p.open}
      aria-controls={p.controls}
      onActivate={p.onToggle}
    >
      {p.open ? p.texts.lessLabel : p.texts.moreLabel}
    </ShFocusable>
  );
}

/** A text cut to a few lines with a button that shows the rest and cuts it again; the button is
 *  there only when something is cut. */
export function ShExpandableText(p: ShExpandableTextProps) {
  const [open, setOpen] = useState(false);
  const text = useRef<HTMLDivElement>(null);
  // Open, nothing is cut, and the button stays to close it again.
  const cut = useOverflows(text);
  const id = useId();
  return (
    <div className="sh-expandable">
      <div
        ref={text}
        id={id}
        className="sh-expandable__text"
        data-sh-open={open || undefined}
        style={{ "--sh-lines": p.lines ?? 3 } as CSSProperties}
      >
        {p.children}
      </div>
      {cut || open ? (
        <Toggle open={open} controls={id} onToggle={() => setOpen(!open)} texts={p} />
      ) : null}
    </div>
  );
}
