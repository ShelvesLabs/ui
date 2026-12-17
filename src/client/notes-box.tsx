import { useMemo } from "react";
import type { CSSProperties } from "react";
import { ShFocusable } from "../focus";
import { readNotes } from "./notes";
import { RichText } from "./rich-text";

/** Props of {@link ShNotesBox}. */
export interface ShNotesBoxProps {
  /** What the notes are of, such as a version. */
  title: string;
  /** The release's date, as the caller formats it. */
  date?: string;
  /** The notes, in the notes reader's subset of Markdown. */
  notes?: string;
  /** Where the body is cut, with a fade, in px. */
  height: number;
  /** Runs when the box is activated, such as opening the whole notes. */
  onActivate: () => void;
}

/** A version's notes in short: the date, the title and the start of the notes, one focus stop. */
export function ShNotesBox(p: ShNotesBoxProps) {
  const notes = useMemo(() => readNotes(p.notes ?? ""), [p.notes]);
  return (
    <ShFocusable className="sh-notes-box" onActivate={p.onActivate}>
      {p.date ? <span className="sh-notes-box__date">{p.date}</span> : null}
      <span className="sh-notes-box__title">{p.title}</span>
      <div className="sh-notes-box__body" style={{ "--sh-cut": `${p.height}px` } as CSSProperties}>
        <RichText blocks={notes.blocks} />
      </div>
    </ShFocusable>
  );
}
