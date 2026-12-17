import { useState } from "react";
import type { ReactNode } from "react";
import { ShSearchField } from "../controls";
import type { ShSearchFieldProps } from "../controls";
import { ShFocusable, closeOnCancel, focusElement } from "../focus";
import { useSh } from "../provider";

/** One suggestion under a {@link ShSuggestSearch}. */
export interface ShSuggestion {
  /** Stable key; what `onPick` receives. */
  id: string;
  /** The suggestion's text. */
  label: ReactNode;
  /** A short line under the label. */
  detail?: ReactNode;
}

/** Props of {@link ShSuggestSearch}: the search field's props plus the suggestions. */
export interface ShSuggestSearchProps extends ShSearchFieldProps {
  /** What the caller found for the text so far, best first; the list shows while there is text
   *  and at least one. */
  suggestions: ReadonlyArray<ShSuggestion>;
  /** Runs with the id of the suggestion that A picked. */
  onPick: (id: string) => void;
  /** The list's name ("Suggestions"). */
  listLabel: string;
}

/** A search field with the caller's suggestions under it: down goes into them, A picks one, and B
 *
 * @example
 * <ShSuggestSearch value={text} onChange={setText} suggestions={found} onPick={open} listLabel="Suggestions" />
 *  on one goes back to the field. */
export function ShSuggestSearch(p: ShSuggestSearchProps) {
  const { suggestions, onPick, listLabel, ...field } = p;
  const { ui } = useSh();
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const back = () => focusElement(ui, box?.querySelector(".sh-search__field"));
  const open = p.value.trim() !== "" && suggestions.length > 0;
  return (
    <div className="sh-suggest" ref={setBox}>
      <ShSearchField {...field} />
      {open ? (
        <ShFocusable
          className="sh-choice-list"
          role="listbox"
          aria-label={listLabel}
          flow="vertical"
        >
          {suggestions.map((s) => (
            <ShFocusable
              key={s.id}
              className="sh-choice"
              role="option"
              aria-selected={false}
              onActivate={() => onPick(s.id)}
              {...closeOnCancel(ui, back)}
            >
              <span className="sh-choice__text">
                <span className="sh-choice__label">{s.label}</span>
                {s.detail ? <span className="sh-choice__desc">{s.detail}</span> : null}
              </span>
            </ShFocusable>
          ))}
        </ShFocusable>
      ) : null}
    </div>
  );
}
