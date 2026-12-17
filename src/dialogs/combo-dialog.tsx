import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { ShButton } from "../controls";
import { ShFocusable, focusElement, hasFocusTarget } from "../focus";
import type { ShPress } from "../focus";
import { ShKeyCombo } from "../media";
import type { ShComboKey } from "../media";
import { useDialogClose, useSh } from "../provider";
import { useFramed } from "./modal";

/** Props of {@link ShComboDialog}. */
export interface ShComboDialogProps {
  /** The dialog's heading. */
  title: ReactNode;
  /** A line telling what to press. */
  hint?: ReactNode;
  /** The most parts a combination takes; three by default. */
  maxKeys?: number;
  /** Gets the parts in the order they were pressed, once all of them are released. */
  onDone: (combo: ShComboKey[]) => void;
  /** B pressed and released alone, or the cancel button. */
  onCancel: () => void;
  /** Text of the cancel button. */
  cancelLabel: string;
  /** Passed by the host's modal stack; called after either outcome. */
  closeModal?: () => void;
  /** The parts as the caller reads them, such as from a reading of the controller that also sees
   *  the back buttons. Given, the dialog shows them and takes no part of its own; B pressed and
   *  released alone while none is shown still cancels. */
  parts?: ReadonlyArray<ShComboKey>;
  /** With `parts`: the combination is whole, and the dialog reports `parts` and closes. */
  complete?: boolean;
}

const same = (a: ShComboKey, b: ShComboKey) =>
  "button" in a ? "button" in b && a.button === b.button : "key" in b && a.key === b.key;

const isNew = (list: ReadonlyArray<ShComboKey>, part: ShComboKey) =>
  !list.some((h) => same(h, part));

const isCancel = (part: ShComboKey) => "button" in part && part.button === "CANCEL";

function keyPart(e: KeyboardEvent): ShComboKey {
  if (e.key === "Escape") return { button: "CANCEL" };
  return { key: e.key.length === 1 ? e.key.toUpperCase() : e.key };
}

// The parts held and pressed. With the caller's parts the dialog takes only B, while none shows.
function useParts(p: ShComboDialogProps, finish: (outcome: () => void) => void) {
  const held = useRef<ShComboKey[]>([]);
  const pressed = useRef<ShComboKey[]>([]);
  const [shown, setShown] = useState<ShComboKey[]>([]);
  const max = p.maxKeys ?? 3;
  const takes = (part: ShComboKey) =>
    p.parts === undefined || (isCancel(part) && p.parts.length === 0);

  const roomFor = (part: ShComboKey) =>
    pressed.current.length < max && isNew(pressed.current, part);
  const outcomeOf = (combo: ShComboKey[]) =>
    combo.length === 1 && isCancel(combo[0]) ? p.onCancel : () => p.onDone(combo);

  const down = (part: ShComboKey) => {
    if (isNew(held.current, part)) held.current = [...held.current, part];
    if (!takes(part) || !roomFor(part)) return;
    pressed.current = [...pressed.current, part];
    setShown(pressed.current);
  };
  const up = (part: ShComboKey) => {
    held.current = held.current.filter((h) => !same(h, part));
    if (held.current.length > 0 || pressed.current.length === 0) return;
    const combo = pressed.current;
    pressed.current = [];
    // B held while the caller's parts came in is part of their combination.
    if (!p.parts?.length) finish(outcomeOf(combo));
  };
  return { down, up, shown: p.parts ?? shown };
}

/** Waits for a combination of up to `maxKeys` buttons or keys, shown as they are held, and reports
 *  it once they are all released; or shows the caller's parts until the caller says they are
 *  whole. It reads presses only while open. */
export function ShComboDialog(p: ShComboDialogProps) {
  const ctx = useSh();
  const titleId = useId();
  const capture = useRef<HTMLDivElement>(null);
  const closed = useRef(false);
  const closeModal = useDialogClose(p.closeModal);

  useEffect(() => {
    focusElement(ctx.ui, capture.current);
  }, [ctx.ui]);
  useEffect(
    () => () => {
      closed.current = true;
    },
    [],
  );

  const finish = (outcome: () => void) => {
    if (closed.current) return;
    closed.current = true;
    outcome();
    closeModal?.();
  };
  const { down, up, shown } = useParts(p, finish);
  const { complete, parts, onDone } = p;
  useEffect(() => {
    if (complete && parts?.length) finish(() => onDone([...parts]));
  });

  const onPress = (press: ShPress) => {
    if (closed.current) return false;
    if (press.button !== "OTHER" && !press.repeat) down({ button: press.button });
    return true;
  };
  const onRelease = (press: ShPress) => {
    if (!closed.current && press.button !== "OTHER") up({ button: press.button });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (closed.current) return;
    e.preventDefault();
    if (!e.repeat) down(keyPart(e));
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (!closed.current) up(keyPart(e));
  };

  const keys = shown.length > 0 ? <ShKeyCombo keys={shown} /> : null;
  const dialog = (
    <div className="sh-modal sh-combo" role="dialog" aria-labelledby={titleId}>
      <h2 className="sh-modal__title" id={titleId}>
        {p.title}
      </h2>
      {p.hint ? <div className="sh-modal__desc">{p.hint}</div> : null}
      {hasFocusTarget(ctx.ui) ? (
        <ShFocusable
          className="sh-combo__keys"
          focusable
          elementRef={capture}
          onPress={onPress}
          onRelease={onRelease}
        >
          {keys}
        </ShFocusable>
      ) : (
        // Without the host's focus target the keyboard is read whole, on this element only.
        <div
          className="sh-combo__keys"
          tabIndex={0}
          ref={capture}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
        >
          {keys}
        </div>
      )}
      <ShFocusable className="sh-modal__actions" flow="horizontal">
        <ShButton shape="wide" onActivate={() => finish(p.onCancel)}>
          {p.cancelLabel}
        </ShButton>
      </ShFocusable>
    </div>
  );
  return useFramed(ctx, dialog, closeModal, p.onCancel);
}
