import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShChip, ShCircleButton } from "../controls";
import { ShEmptyState } from "../feedback";
import { ShIcon } from "../icons";
import { IconTile, hasText } from "./tile";

/** One notification of the center, as the caller words it. */
export interface ShNotification {
  id: string;
  /** Who it is from (a plugin id, or the hub's); the sender filter compares it. */
  senderId: string;
  /** The sender's name. */
  sender: ReactNode;
  icon: ReactNode;
  /** Icon tile background (CSS color or gradient). */
  iconBg?: string;
  title?: ReactNode;
  body: ReactNode;
  /** The time, formatted by the caller. */
  time: ReactNode;
  /** Set when its toast was not shown: the caller's words, with the reason. */
  notShown?: ReactNode;
}

export interface ShNotificationEntryProps extends Omit<ShNotification, "id" | "senderId"> {
  onDismiss: () => void;
  /** Accessible name of the dismiss button ("Dismiss"). */
  dismissLabel: string;
}

/** Keeps the notifications of one sender (all without one); order is preserved. */
export function filterNotifications<N extends Pick<ShNotification, "senderId">>(
  items: ReadonlyArray<N>,
  senderId?: string | null,
): N[] {
  return senderId ? items.filter((n) => n.senderId === senderId) : [...items];
}

function EntryMeta(p: { sender?: ReactNode; time: ReactNode }) {
  return (
    <span className="sh-notification__meta">
      {p.sender !== undefined ? (
        <>
          <span className="sh-notification__sender">{p.sender}</span>
          <span className="sh-notification__sep" aria-hidden="true">
            ·
          </span>
        </>
      ) : null}
      <span className="sh-notification__time">{p.time}</span>
    </span>
  );
}

/** A center entry: the sender's icon, heading, body, sender and time, the not-shown note, and a
 *  dismiss button; the main part is a focus stop of its own, so the D-pad reads each entry. */
export function ShNotificationEntry(p: ShNotificationEntryProps) {
  const titled = hasText(p.title);
  return (
    <ShFocusable as="li" className="sh-notification" flow="horizontal" focusWithin>
      <ShFocusable className="sh-notification__main" focusable>
        <IconTile className="sh-notification__icon" bg={p.iconBg}>
          {p.icon}
        </IconTile>
        <span className="sh-notification__text">
          <span className="sh-notification__title">{titled ? p.title : p.sender}</span>
          <span className="sh-notification__body">{p.body}</span>
          <EntryMeta sender={titled ? p.sender : undefined} time={p.time} />
          {p.notShown ? <span className="sh-notification__note">{p.notShown}</span> : null}
        </span>
      </ShFocusable>
      <ShCircleButton
        icon={<ShIcon name="close" />}
        label={p.dismissLabel}
        onActivate={p.onDismiss}
      />
    </ShFocusable>
  );
}

/** The sender filter of the list, shown as a chip. */
export interface ShNotificationSenderFilter {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  iconBg?: string;
  /** Accessible name of the remove action ("Show all plugins"). */
  removeLabel: string;
}

export interface ShNotificationListProps {
  /** In the order to show (the hub's center: newest first). */
  notifications: ReadonlyArray<ShNotification>;
  /** Shows only this sender's, with a chip that clears it through `onClearSender`. */
  sender?: ShNotificationSenderFilter | null;
  onClearSender?: () => void;
  onDismiss: (id: string) => void;
  dismissLabel: string;
  /** Shown, with `emptyBody`, when no notification passes the filter. */
  emptyTitle?: ReactNode;
  emptyBody?: ReactNode;
  ariaLabel?: string;
}

function SenderChip(p: { sender: ShNotificationSenderFilter; onClear?: () => void }) {
  const icon =
    p.sender.icon !== undefined ? (
      <IconTile className="sh-notification-list__chip-icon" bg={p.sender.iconBg}>
        {p.sender.icon}
      </IconTile>
    ) : undefined;
  return (
    <ShFocusable className="sh-notification-list__toolbar" flow="horizontal">
      {p.onClear ? (
        <ShChip
          icon={icon}
          label={p.sender.label}
          selected
          onRemove={p.onClear}
          removeLabel={p.sender.removeLabel}
        />
      ) : (
        <ShChip icon={icon} label={p.sender.label} selected />
      )}
    </ShFocusable>
  );
}

function Entries(p: ShNotificationListProps & { shown: ReadonlyArray<ShNotification> }) {
  if (p.shown.length === 0 && hasText(p.emptyTitle))
    return <ShEmptyState title={p.emptyTitle} body={p.emptyBody} />;
  return (
    <ul className="sh-notification-list__items" aria-label={p.ariaLabel}>
      {p.shown.map(({ id, senderId: _sender, ...n }) => (
        <ShNotificationEntry
          key={id}
          {...n}
          onDismiss={() => p.onDismiss(id)}
          dismissLabel={p.dismissLabel}
        />
      ))}
    </ul>
  );
}

/** The notification center: the sender chip while filtered, then the entries in order, or the empty
 *  state. The clear action is the caller's, and removes what `filterNotifications` keeps. */
export function ShNotificationList(p: ShNotificationListProps) {
  const shown = filterNotifications(p.notifications, p.sender?.id);
  return (
    <div className="sh-notification-list">
      {p.sender ? <SenderChip sender={p.sender} onClear={p.onClearSender} /> : null}
      <Entries {...p} shown={shown} />
    </div>
  );
}
