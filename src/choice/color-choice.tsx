import { useState } from "react";
import type { CSSProperties } from "react";
import { ShFocusable } from "../focus";
import { ShTextField } from "../controls";

/** A swatch of {@link ShColorChoice}. */
export interface ShColor {
  /** A CSS color; reported as given. */
  value: string;
  /** The color's name, for assistive technology and the footer. */
  name: string;
}

/** Props of {@link ShColorChoice}. */
export interface ShColorChoiceProps {
  /** Accessible name of the group. */
  label: string;
  /** The swatches, in order. */
  colors: ReadonlyArray<ShColor>;
  /** The chosen color, compared with a swatch's `value` as written. */
  value: string;
  /** Gets a swatch's `value`, or the hex color typed in the custom field. */
  onChange: (value: string) => void;
  /** Adds a last stop with a text field for a hex color, named by this text. */
  customLabel?: string;
}

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Swatches in one horizontal group, the chosen one with the check; optionally a hex field. */
export function ShColorChoice(p: ShColorChoiceProps) {
  const [draft, setDraft] = useState("");
  const known = p.colors.some((c) => c.value === p.value);
  return (
    <ShFocusable className="sh-colors" role="radiogroup" aria-label={p.label} flow="horizontal">
      {p.colors.map((c) => (
        <ShFocusable
          key={c.value}
          as="button"
          className="sh-swatch"
          role="radio"
          aria-checked={c.value === p.value}
          aria-label={c.name}
          title={c.name}
          data-sh-chosen={c.value === p.value ? "true" : undefined}
          style={{ "--sh-swatch": c.value } as CSSProperties}
          focusable
          onActivate={() => c.value !== p.value && p.onChange(c.value)}
        />
      ))}
      {p.customLabel ? (
        <ShTextField
          id={`${p.label}-custom`.replace(/\s+/g, "-")}
          inline
          label={p.customLabel}
          width={110}
          placeholder={known ? "#rrggbb" : p.value}
          value={draft}
          onChange={setDraft}
          onSubmit={(typed) => {
            if (HEX.test(typed.trim())) p.onChange(typed.trim());
          }}
        />
      ) : null}
    </ShFocusable>
  );
}
