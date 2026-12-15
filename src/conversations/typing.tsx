import type { ReactNode } from "react";

/** Props of {@link ShTypingNote}. */
export interface ShTypingNoteProps {
  /** Who is writing, in the plugin's words ("Ana is typing…"); nothing shows without it. */
  text?: ReactNode;
}

/** The note that someone is writing, faded in over the foot of the messages above it and read
 *  out as it changes. */
export function ShTypingNote(p: ShTypingNoteProps) {
  return (
    <div className="sh-typing" data-sh-shown={p.text ? true : undefined} aria-live="polite">
      {p.text}
    </div>
  );
}
