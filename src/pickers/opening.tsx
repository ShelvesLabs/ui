import { useRef, useState } from "react";
import type { ReactElement, ReactNode, RefObject } from "react";
import { ShFocusable, focusElement } from "../focus";
import { useSh } from "../provider";
import { ShButton, ShButtonSet } from "../controls";
import { useShModal } from "../dialogs";

// A picker that a row or a chip opens: in a dialog on the host's modal stack, or, without one, in
// place right after the trigger. Closing in place gives the focus back to `trigger`, or to the
// element before the place, which is the row.
export function useOpening(trigger?: RefObject<HTMLElement | null>) {
  const { ui } = useSh();
  const show = useShModal();
  const place = useRef<HTMLElement>(null);
  const [open, setOpen] = useState(false);
  const close = () => {
    focusElement(ui, trigger?.current ?? place.current?.previousElementSibling);
    setOpen(false);
  };
  return {
    open,
    close,
    toggle(dialog: ReactElement) {
      if (open) close();
      else if (!show(dialog)) setOpen(true);
    },
    place: (body: ReactNode) =>
      open ? (
        <ShFocusable elementRef={place} className="sh-picker-place" onCancel={close}>
          {body}
        </ShFocusable>
      ) : null,
  };
}

export function DoneButtons(p: {
  texts: { done: string; cancel: string };
  onCancel?: () => void;
  onDone: () => void;
}) {
  return (
    <ShButtonSet fill>
      <ShButton shape="wide" onActivate={() => p.onCancel?.()}>
        {p.texts.cancel}
      </ShButton>
      <ShButton shape="wide" variant="primary" onActivate={p.onDone}>
        {p.texts.done}
      </ShButton>
    </ShButtonSet>
  );
}
