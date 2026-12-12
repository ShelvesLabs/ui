import { useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent, ReactNode } from "react";
import { ShCircleButton, ShField, useLeaveInput, useTextFocus } from "../controls";
import { ShFocusable } from "../focus";
import { ShIcon } from "../icons";

export interface ShSecretFieldProps {
  /** Id of the input; the description gets `<id>-desc`. */
  id: string;
  label: ReactNode;
  description?: ReactNode;
  value: string;
  onChange: (value: string) => void;
  /** Enter in the field. */
  onSubmit?: (value: string) => void;
  placeholder?: string;
  /** The names of the button that shows the text and of the one that hides it again, also the
   *  footer text of X on the box. */
  showLabel: string;
  hideLabel: string;
  /** Still a focus stop, drawn faded; nothing goes into the input. */
  disabled?: boolean;
}

/** A text kept out of view, such as a key or a password, with a button that shows it and hides it
 *  again; X on the box does the same. It starts hidden. */
export function ShSecretField(p: ShSecretFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLElement>(null);
  const stop = useTextFocus(input, p.disabled);
  const leaveInput = useLeaveInput(input, box);
  const [shown, setShown] = useState(false);
  const flip = () => setShown(!shown);
  const flipLabel = shown ? p.hideLabel : p.showLabel;
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") p.onSubmit?.(p.value);
  };
  return (
    <ShField label={p.label} description={p.description} htmlFor={p.id}>
      <ShFocusable className="sh-input sh-secret" flow="horizontal" focusWithin>
        <ShFocusable
          className="sh-secret__box"
          elementRef={box}
          onDirection={leaveInput}
          onSecondary={p.disabled ? undefined : flip}
          secondaryLabel={flipLabel}
          disabled={p.disabled}
          {...stop}
        >
          <input
            ref={input}
            id={p.id}
            className="sh-input__field"
            type={shown ? "text" : "password"}
            autoComplete="off"
            spellCheck={false}
            value={p.value}
            placeholder={p.placeholder}
            disabled={p.disabled}
            aria-describedby={p.description ? `${p.id}-desc` : undefined}
            onChange={(e: ChangeEvent<HTMLInputElement>) => p.onChange(e.target.value)}
            onKeyDown={onKeyDown}
          />
        </ShFocusable>
        <ShCircleButton
          icon={<ShIcon name={shown ? "eye-off" : "eye"} />}
          label={flipLabel}
          disabled={p.disabled}
          onActivate={flip}
        />
      </ShFocusable>
    </ShField>
  );
}
