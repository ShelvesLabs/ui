import { useState } from "react";
import { ShIcon } from "../icons";
import { ShButton } from "../controls";

/** Copies a text: the host's `copyText`, or any function that answers when it is done. */
export type ShCopy = (text: string) => Promise<unknown>;

/** The texts of a copy button; the library has none of its own. */
export interface ShCopyTexts {
  /** The button's label, and its name when it shows only the icon. */
  copy: string;
  /** Shown after a copy went through. */
  done: string;
  /** Shown after a copy was refused or failed. */
  failed: string;
}

/** Props of {@link ShCopyButton}. */
export interface ShCopyButtonProps {
  /** The text the button copies. */
  text: string;
  /** What does the copying, such as the host's `copyText`. */
  copy: ShCopy;
  /** The button's labels for each stage of a copy. */
  texts: ShCopyTexts;
  /** `square` draws the icon alone. */
  shape?: "square";
  /** Dims the button and ignores activation. */
  disabled?: boolean;
}

type Answer = "busy" | "done" | "failed";

// A refusal answers `false` or `{ ok: false }`; anything else is a copy that went through.
const refused = (answer: unknown) =>
  answer === false ||
  (typeof answer === "object" && answer !== null && (answer as { ok?: unknown }).ok === false);

// The copy behind a button: one copy at a time, and its answer kept for the text it copied.
export function useCopy(text: string, copy: ShCopy) {
  const [answer, setAnswer] = useState<{ text: string; state: Answer }>();
  const state = answer?.text === text ? answer.state : undefined;
  const run = () => {
    if (state === "busy") return;
    setAnswer({ text, state: "busy" });
    copy(text).then(
      (result) => setAnswer({ text, state: refused(result) ? "failed" : "done" }),
      () => setAnswer({ text, state: "failed" }),
    );
  };
  // A copy still pending keeps its answer coming.
  const clear = () => setAnswer((a) => (a?.state === "busy" ? a : undefined));
  return { state, run, clear };
}

type Copying = ReturnType<typeof useCopy>;

// The button for a copy in any state, so the code block's head shows the copy its body starts.
export function CopyView(p: Copying & Omit<ShCopyButtonProps, "text" | "copy">) {
  const said =
    p.state === "done" ? p.texts.done : p.state === "failed" ? p.texts.failed : undefined;
  const square = p.shape === "square";
  return (
    <span className="sh-copy" data-sh-answer={p.state} onBlur={p.clear}>
      <ShButton
        shape={square ? "square" : undefined}
        icon={p.state === "done" ? <span aria-hidden="true">✓</span> : <ShIcon name="copy" />}
        ariaLabel={square ? (said ?? p.texts.copy) : undefined}
        busy={p.state === "busy" && !square ? p.texts.copy : undefined}
        disabled={p.disabled}
        onActivate={p.run}
      >
        {square ? null : (said ?? p.texts.copy)}
      </ShButton>
      <span className="sh-sr-only" role="status">
        {said}
      </span>
    </span>
  );
}

/**
 * A button that copies the text and says whether it went, until the focus leaves it.
 *
 * @example
 * <ShCopyButton text={address} copy={host.copyText} texts={{ copy: "Copy", done: "Copied", failed: "Could not copy" }} />
 */
export function ShCopyButton(p: ShCopyButtonProps) {
  return <CopyView {...useCopy(p.text, p.copy)} {...p} />;
}
