import type { ReactNode } from "react";
import { ShFocusable } from "../focus";

/** One card of {@link ShChoiceCards}. */
export interface ShChoiceCard<T extends string = string> {
  /** The value reported when the card is chosen. */
  value: T;
  /** The card's heading. */
  title: ReactNode;
  /** Text under the heading. */
  body?: ReactNode;
  /** Cannot be chosen. */
  disabled?: boolean;
}

/** Props of {@link ShChoiceCards}. */
export interface ShChoiceCardsProps<T extends string = string> {
  /** The cards, in order. */
  cards: ReadonlyArray<ShChoiceCard<T>>;
  /** The chosen card's value. */
  value: T;
  /** Gets the value of the card activated, only when it differs from the current one. */
  onChange: (value: T) => void;
  /** Accessible name of the group. */
  ariaLabel: string;
}

/** One choice among full-width cards, each with a round marker, a title and a body. Moving focus
 *  never changes the choice; activating a card does. */
export function ShChoiceCards<T extends string>(p: ShChoiceCardsProps<T>) {
  return (
    <ShFocusable
      className="sh-choice-cards"
      role="radiogroup"
      aria-label={p.ariaLabel}
      flow="vertical"
    >
      {p.cards.map((card) => (
        <ShFocusable
          key={card.value}
          as="button"
          role="radio"
          className="sh-choice-card"
          aria-checked={card.value === p.value}
          disabled={card.disabled}
          onActivate={() => {
            if (card.value !== p.value) p.onChange(card.value);
          }}
        >
          <span className="sh-choice-card__marker" aria-hidden="true" />
          <span className="sh-choice-card__text">
            <span className="sh-choice-card__title">{card.title}</span>
            {card.body ? <span className="sh-choice-card__body">{card.body}</span> : null}
          </span>
        </ShFocusable>
      ))}
    </ShFocusable>
  );
}
