import { useRef } from "react";
import type { CSSProperties, ChangeEvent, KeyboardEvent, ReactNode } from "react";
import { useTextFocus } from "../controls/field";
import { ShFocusable } from "../focus";
import { ShIcon } from "../icons";

/** Props of {@link ShComposer}. */
export interface ShComposerProps {
  /** The text being written. */
  value: string;
  /** Each edit, with the whole new text. */
  onChange: (value: string) => void;
  /** Enter or the send button, with the text; never with text that is only blanks. */
  onSend: (value: string) => void;
  /** Accessible name of the text. */
  label: string;
  /** Accessible name of the send button. */
  sendLabel: string;
  /** Shown while the field is empty. */
  placeholder?: string;
  /** The most lines shown; longer text scrolls inside. @default 1 */
  lines?: number;
  /** The most characters the text takes. */
  maxLength?: number;
  /** Still a focus stop, drawn faded; nothing is written or sent. */
  disabled?: boolean;
  /** While the last message is on its way: the text can be written, not sent. */
  busy?: boolean;
  /** Above the field, such as the message being answered with a way to drop it. */
  reply?: ReactNode;
  /** Before the field, such as a button that adds a picture. */
  attach?: ReactNode;
}

/** The field a message is written in, with its send button. Nothing is sent but by Enter or the
 *  button. The box is the focus stop: A puts the caret in it and brings up the client's keyboard;
 *  Enter sends and Shift+Enter starts a line. The send button is for the pointer. The plugin's
 *  slots go above the field (`reply`) and before it (`attach`). */
export function ShComposer(p: ShComposerProps) {
  const text = useRef<HTMLTextAreaElement>(null);
  const ready = !p.disabled && !p.busy && p.value.trim() !== "";
  const send = () => {
    if (ready) p.onSend(p.value);
  };
  const stop = useTextFocus(
    text,
    { value: p.value, onText: p.onChange, onEnter: send },
    p.disabled,
  );
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    send();
  };
  return (
    <div
      className="sh-composer"
      style={{ "--sh-composer-lines": p.lines ?? 1 } as CSSProperties}
      aria-busy={p.busy || undefined}
    >
      {p.reply ? <div className="sh-composer__reply">{p.reply}</div> : null}
      {p.attach ? <div className="sh-composer__attach">{p.attach}</div> : null}
      <ShFocusable className="sh-composer__box" focusWithin disabled={p.disabled} {...stop}>
        <textarea
          ref={text}
          className="sh-composer__input"
          rows={1}
          value={p.value}
          placeholder={p.placeholder}
          aria-label={p.label}
          maxLength={p.maxLength}
          disabled={p.disabled}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) => p.onChange(e.target.value)}
          onKeyDown={onKeyDown}
        />
      </ShFocusable>
      <button
        type="button"
        className="sh-composer__send"
        aria-label={p.sendLabel}
        disabled={!ready}
        onClick={send}
      >
        <ShIcon name="arrow-up" />
      </button>
    </div>
  );
}
