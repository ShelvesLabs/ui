import type { ReactNode } from "react";
import { ShFocusable } from "../focus";

export interface ShChoiceCard<T extends string = string> {
  value: T;
  title: ReactNode;
  body?: ReactNode;
  disabled?: boolean;
}

export interface ShChoiceCardsProps<T extends string = string> {
  cards: ReadonlyArray<ShChoiceCard<T>>;
  value: T;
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
