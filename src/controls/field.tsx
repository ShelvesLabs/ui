import { useEffect, useLayoutEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import { focusElement, hasFocusTarget } from "../focus";
import type { ShDirection } from "../focus";
import type { HostKeyboardInput, HostUiPort } from "../host-port";
import { useSh } from "../provider";

/** Props of {@link ShField}. */
export interface ShFieldProps {
  /** The field's name, drawn above the control. */
  label: ReactNode;
  /** A line under the control, tied to it for assistive technology. */
  description?: ReactNode;
  /** The control (input, dropdown, segmented). */
  children: ReactNode;
  /** Id of the input; the description gets `<id>-desc` for aria-describedby. */
  htmlFor?: string;
}

type TextElement = HTMLInputElement | HTMLTextAreaElement;

/** What a text field gives the host's keyboard to write through: its text, the call that takes
 *  the new text, and what Enter and the keyboard's closing do. Without `onEnter` a text area takes
 *  Enter as a new line. */
interface TypedText {
  value: string;
  onText: (text: string) => void;
  onEnter?: () => void;
  onClose?: () => void;
}

// Where the keys go while the host's keyboard is open: at the caret, or at the end while there is
// none.
interface Typing {
  caret: number | null;
  close: () => void;
}

function erase(text: string, at: number) {
  if (at === 0) return null;
  const head = Array.from(text.slice(0, at)).slice(0, -1).join("");
  return { text: head + text.slice(at), caret: head.length };
}

// A key's name is one capitalised word, such as `Tab` or `ArrowLeft`; anything else is text.
function insert(el: TextElement, text: string, at: number, key: string) {
  const long = el.maxLength >= 0 && text.length + key.length > el.maxLength;
  if (long || /^[A-Z][A-Za-z0-9]+$/.test(key)) return null;
  return { text: text.slice(0, at) + key + text.slice(at), caret: at + key.length };
}

// One key as the host gives it: text goes in at the caret and Backspace takes out the character
// before it; other key names write nothing.
function press(t: Typing, el: TextElement, text: string, key: string) {
  const at = Math.min(t.caret ?? text.length, text.length);
  const next = key === "Backspace" ? erase(text, at) : insert(el, text, at, key);
  if (next && t.caret !== null) t.caret = next.caret;
  return next?.text;
}

function hear(
  typing: RefObject<Typing | null>,
  latest: RefObject<TypedText>,
  el: TextElement,
  t: Typing,
): HostKeyboardInput {
  const onKey = (key: string) => {
    const text = press(t, el, latest.current.value, key);
    if (text !== undefined) latest.current.onText(text);
  };
  const onEnter = () => {
    if (latest.current.onEnter) latest.current.onEnter();
    else if (el.tagName === "TEXTAREA") onKey("\n");
  };
  const onClose = () => {
    if (typing.current !== t) return;
    typing.current = null;
    latest.current.onClose?.();
  };
  return { onKey, onEnter, onClose };
}

// Takes the caret out of the input, answering where it was; null when the input did not hold it or
// has no caret to read, as a number input.
function takeCaret(el: TextElement): number | null {
  if (el.ownerDocument.activeElement !== el) return null;
  el.blur();
  return el.selectionStart;
}

// The caret goes into the input, and the client's keyboard comes up for it where the host has one:
// a controller has no other way to type. A host keyboard that hands over its keys gets them written
// here instead, and the input is left without the caret: with it, the client could write each key
// into the input as well.
function startTyping(
  ui: HostUiPort,
  typing: RefObject<Typing | null>,
  latest: RefObject<TypedText>,
  el: TextElement,
) {
  typing.current?.close();
  const t: Typing = { caret: takeCaret(el), close: () => {} };
  typing.current = t;
  const opened = ui.keyboard?.open?.(el, hear(typing, latest, el, t));
  if (opened?.ok) {
    t.close = opened.close;
    return;
  }
  typing.current = null;
  el.focus();
  ui.keyboard?.show?.(el);
}

/**
 * The focus-stop props of the box around a text input. The client's navigation reaches only its
 * focus targets, never a bare input, so the box is the stop and its activation focuses the input,
 * or opens the host's keyboard for it, whose keys reach the field through `typed`.
 * Without the host's focus target the input itself is the tab stop.
 */
export function useTextFocus(
  input: RefObject<TextElement | null>,
  typed: TypedText,
  disabled?: boolean,
) {
  const { ui } = useSh();
  const latest = useRef(typed);
  const typing = useRef<Typing | null>(null);
  useLayoutEffect(() => {
    latest.current = typed;
  });
  // A field gone while the keyboard is open closes it and hears nothing more.
  useEffect(
    () => () => {
      const t = typing.current;
      typing.current = null;
      t?.close();
    },
    [],
  );
  const activate = () => input.current && startTyping(ui, typing, latest, input.current);
  return {
    role: "group",
    tabIndex: hasFocusTarget(ui) ? undefined : -1,
    onActivate: disabled ? undefined : activate,
  };
}

/**
 * The direction handler of the stop around an input. The client moves on from its focus stop, not
 * from the input inside it: with the caret in the input, up or down would first bring the focus
 * back to the stop. Handing it back before the move lets one press reach what is above or below.
 */
export function useLeaveInput(
  input: RefObject<HTMLElement | null>,
  stop: RefObject<HTMLElement | null>,
) {
  const { ui } = useSh();
  return (dir: ShDirection) => {
    const el = input.current;
    if ((dir === "up" || dir === "down") && el && el.ownerDocument.activeElement === el) {
      focusElement(ui, stop.current);
    }
    return false;
  };
}

/** Labeled field for modals and forms (name, URL, search). */
export function ShField(props: ShFieldProps) {
  const descId = props.htmlFor ? `${props.htmlFor}-desc` : undefined;
  return (
    <div className="sh-field">
      <label className="sh-field__label" htmlFor={props.htmlFor}>
        {props.label}
      </label>
      {props.children}
      {props.description ? (
        <span className="sh-field__desc" id={descId}>
          {props.description}
        </span>
      ) : null}
    </div>
  );
}
