import type { CSSProperties, ReactNode } from "react";

/** Props of {@link ShNote}. */
export interface ShNoteProps {
  /** The text. */
  children?: ReactNode;
  /** Drawn before the text. */
  icon?: ReactNode;
  /** `note`: small dim text, inset like a row's (the default). `hint`: a line under a page's
   *  title, with no inset. `empty`: where a short list has nothing, in faint italics. */
  kind?: "note" | "hint" | "empty";
  /** Centers the text. */
  center?: boolean;
  /** The most lines it takes; past them the text ends in an ellipsis. */
  lines?: number;
  /** A span inside the text around it, with no inset of its own: a note inside a row's
   *  description. `center` and `lines` are for the note on its own line. */
  inline?: boolean;
}

const clamp = (lines?: number) =>
  lines ? ({ "--sh-note-lines": String(lines) } as CSSProperties) : undefined;

const marks = (p: ShNoteProps) => ({
  "data-sh-note": p.kind === "note" ? undefined : p.kind,
  "data-sh-center": p.center ? "true" : undefined,
  "data-sh-lines": p.lines ? "true" : undefined,
  "data-sh-inline": p.inline ? "true" : undefined,
});

/** A short line of quiet text: a note under rows, a hint under a title, an empty list's line,
 *  or a note in a row's description. */
export function ShNote(p: ShNoteProps) {
  const Note = p.inline ? "span" : "p";
  return (
    <Note className="sh-note" {...marks(p)} style={clamp(p.lines)}>
      {p.icon ? <span className="sh-note__icon">{p.icon}</span> : null}
      <span>{p.children}</span>
    </Note>
  );
}
