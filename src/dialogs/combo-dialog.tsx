import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { ShButton } from "../controls";
import { ShFocusable, focusElement, hasFocusTarget } from "../focus";
import type { ShPress } from "../focus";
import { ShKeyCombo } from "../media";
import type { ShComboKey } from "../media";
import { useDialogClose, useSh } from "../provider";
import { useFramed } from "./modal";

export interface ShComboDialogProps {
  title: ReactNode;
  hint?: ReactNode;
  /** The most parts a combination takes; three by default. */
  maxKeys?: number;
  /** Gets the parts in the order they were pressed, once all of them are released. */
  onDone: (combo: ShComboKey[]) => void;
  /** B pressed and released alone, or the cancel button. */
  onCancel: () => void;
  cancelLabel: string;
  /** Passed by the host's modal stack; called after either outcome. */
  closeModal?: () => void;
}

const same = (a: ShComboKey, b: ShComboKey) =>
  "button" in a ? "button" in b && a.button === b.button : "key" in b && a.key === b.key;

function keyPart(e: KeyboardEvent): ShComboKey {
  if (e.key === "Escape") return { button: "CANCEL" };
  return { key: e.key.length === 1 ? e.key.toUpperCase() : e.key };
}

/** Waits for a combination of up to `maxKeys` buttons or keys, shown as they are held, and reports
 *  it once they are all released. It reads presses only while open. */
export function ShComboDialog(p: ShComboDialogProps) {
  const ctx = useSh();
  const titleId = useId();
  const capture = useRef<HTMLDivElement>(null);
  const held = useRef<ShComboKey[]>([]);
  const pressed = useRef<ShComboKey[]>([]);
  const closed = useRef(false);
  const [shown, setShown] = useState<ShComboKey[]>([]);
  const max = p.maxKeys ?? 3;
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
    closed.current = true;
    outcome();
    closeModal?.();
  };
  const down = (part: ShComboKey) => {
    if (!held.current.some((h) => same(h, part))) held.current = [...held.current, part];
    if (pressed.current.length >= max || pressed.current.some((k) => same(k, part))) return;
    pressed.current = [...pressed.current, part];
    setShown(pressed.current);
  };
  const up = (part: ShComboKey) => {
    held.current = held.current.filter((h) => !same(h, part));
    const combo = pressed.current;
    if (held.current.length > 0 || combo.length === 0) return;
    const cancel = combo.length === 1 && "button" in combo[0] && combo[0].button === "CANCEL";
    finish(cancel ? p.onCancel : () => p.onDone(combo));
  };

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
