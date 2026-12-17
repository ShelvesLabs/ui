import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShButton, ShCircleButton } from "../controls";
import { ShIcon } from "../icons";

/** An action a notice offers, drawn as a button under its text. */
export interface ShNoticeAction {
  /** The button's text. */
  label: string;
  /** What the button does. */
  onActivate: () => void;
}

/** Props of {@link ShNoticeRow}. */
export interface ShNoticeRowProps {
  /** The sender's icon, or the art of the game the notice is about. */
  media: ReactNode;
  /** The notice's title, at the client's title size. */
  title: ReactNode;
  /** The text under the title. */
  body?: ReactNode;
  /** When it came, formatted by the caller ("2 h"). */
  time: ReactNode;
  /** Draws the unread dot; leave it off where the user turned the dot off. */
  unread?: boolean;
  /** The dot's name for assistive technology ("Unread"). */
  unreadLabel?: string;
  /** Only the actions the notice has; none draws no buttons. */
  actions?: ReadonlyArray<ShNoticeAction>;
  /** What A on the notice does, such as opening what it is about. */
  onActivate?: () => void;
  /** Deletes the notice, by its button and by X on the notice. */
  onDelete?: () => void;
  /** The delete button's name and X's footer text ("Delete"). */
  deleteLabel?: string;
}

function Actions(p: { actions?: ReadonlyArray<ShNoticeAction> }) {
  if (!p.actions?.length) return null;
  return (
    <ShFocusable className="sh-notice__actions" flow="horizontal">
      {p.actions.map((action) => (
        <ShButton key={action.label} onActivate={action.onActivate}>
          {action.label}
        </ShButton>
      ))}
    </ShFocusable>
  );
}

/**
 * A notice as the client lists its own: the sender's icon or a game's art, the title at the
 * client's size with the time small at its end, the body, the unread dot when asked, the notice's
 * own actions when it has any, and a delete button.
 *
 * @example
 * <ShNoticeRow media={<img src={art} alt="" />} title="Shelf ready" time="2 h" unread
 *   unreadLabel="Unread" onDelete={remove} deleteLabel="Delete" />
 */
export function ShNoticeRow(p: ShNoticeRowProps) {
  return (
    <ShFocusable as="li" className="sh-notice" flow="vertical" focusWithin>
      <ShFocusable className="sh-notice__top" flow="horizontal">
        <ShFocusable
          className="sh-notice__main"
          focusable
          onActivate={p.onActivate}
          onSecondary={p.onDelete}
          secondaryLabel={p.onDelete ? p.deleteLabel : undefined}
        >
          <span className="sh-notice__media">{p.media}</span>
          <span className="sh-notice__text">
            <span className="sh-notice__head">
              <span className="sh-notice__title">{p.title}</span>
              <span className="sh-notice__time">{p.time}</span>
            </span>
            {p.body ? <span className="sh-notice__body">{p.body}</span> : null}
          </span>
          {p.unread ? (
            <span className="sh-dot sh-notice__dot" role="img" aria-label={p.unreadLabel} />
          ) : null}
        </ShFocusable>
        {p.onDelete ? (
          <ShCircleButton
            icon={<ShIcon name="close" />}
            label={p.deleteLabel ?? ""}
            onActivate={p.onDelete}
          />
        ) : null}
      </ShFocusable>
      <Actions actions={p.actions} />
    </ShFocusable>
  );
}

/** Props of {@link ShNoticeList}. */
export interface ShNoticeListProps {
  /** The list's name ("Shelf notices"). */
  label: string;
  /** {@link ShNoticeRow}s, newest first. */
  children?: ReactNode;
  /** Deletes every notice; with it, a button after the list. */
  onDeleteAll?: () => void;
  /** That button's label ("Delete all"). */
  deleteAllLabel?: string;
}

/** Notices one under the other, with a button that deletes them all when the caller offers it. */
export function ShNoticeList(p: ShNoticeListProps) {
  return (
    <ShFocusable className="sh-notice-list" flow="vertical">
      <ul className="sh-notice-list__items" aria-label={p.label}>
        {p.children}
      </ul>
      {p.onDeleteAll ? <ShButton onActivate={p.onDeleteAll}>{p.deleteAllLabel}</ShButton> : null}
    </ShFocusable>
  );
}
