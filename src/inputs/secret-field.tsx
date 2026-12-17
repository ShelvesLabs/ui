import { useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent, ReactNode } from "react";
import { ShCircleButton, ShField, useLeaveInput, useTextFocus } from "../controls";
import { ShFocusable } from "../focus";
import { ShIcon } from "../icons";

/** Props of {@link ShSecretField}. */
export interface ShSecretFieldProps {
  /** Id of the input; the description gets `<id>-desc`. */
  id: string;
  /** The field's name. */
  label: ReactNode;
  /** A line under the name. */
  description?: ReactNode;
  /** The secret text. */
  value: string;
  /** Runs with the text as it is typed. */
  onChange: (value: string) => void;
  /** Enter in the field. */
  onSubmit?: (value: string) => void;
  /** Hint shown while the field is empty. */
  placeholder?: string;
  /** The names of the button that shows the text and of the one that hides it again, also the
   *  footer text of X on the box. */
  showLabel: string;
  /** Name of the button that hides the text again. */
  hideLabel: string;
  /** Still a focus stop, drawn faded; nothing goes into the input. */
  disabled?: boolean;
}

/** A text kept out of view, such as a key or a password, with a button that shows it and hides it
 *
 * @example
 * <ShSecretField id="key" label="API key" value={key} onChange={setKey} showLabel="Show" hideLabel="Hide" />
 *  again; X on the box does the same. It starts hidden. */
export function ShSecretField(p: ShSecretFieldProps) {
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLElement>(null);
  const submit = () => p.onSubmit?.(p.value);
  const stop = useTextFocus(
    input,
    { value: p.value, onText: p.onChange, onEnter: submit },
    p.disabled,
  );
  const leaveInput = useLeaveInput(input, box);
  const [shown, setShown] = useState(false);
  const flip = () => setShown(!shown);
  const flipLabel = shown ? p.hideLabel : p.showLabel;
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") submit();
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
