import { useMemo } from "react";
import { ShFocusable } from "../focus";
import { readNotes } from "./notes";
import { RichText } from "./rich-text";

/** Props of {@link ShReleaseNotes}. */
export interface ShReleaseNotesProps {
  /** What the notes are of, such as a version. */
  title: string;
  /** The release's date, as the caller formats it. */
  date?: string;
  /** The notes, in the notes reader's subset of Markdown. */
  notes?: string;
  /** Where the full notes are. Shown as text, never opened. */
  address?: string;
  /** The line that follows notes too long to show whole. */
  cutText: string;
}

/** One release's notes: its title and date, the notes block by block, then the address of the
 *  full notes as text. */
export function ShReleaseNotes(p: ShReleaseNotesProps) {
  const notes = useMemo(() => readNotes(p.notes ?? ""), [p.notes]);
  return (
    <article className="sh-release">
      <header className="sh-release__header">
        <h2 className="sh-release__title">{p.title}</h2>
        {p.date && <span className="sh-release__date">{p.date}</span>}
      </header>
      {notes.blocks.map((block, at) => (
        // Each block is a focus stop, so the D-pad reads long notes block by block.
        <ShFocusable key={at} className="sh-release__stop" focusable>
          <RichText blocks={[block]} />
        </ShFocusable>
      ))}
      {notes.cut && (
        <ShFocusable className="sh-release__stop sh-release__more" focusable>
          {p.cutText}
        </ShFocusable>
      )}
      {p.address && (
        <ShFocusable className="sh-release__stop sh-release__more sh-mono" focusable>
          {p.address}
        </ShFocusable>
      )}
    </article>
  );
}
