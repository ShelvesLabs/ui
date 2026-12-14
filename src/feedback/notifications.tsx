import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShChip, ShCircleButton } from "../controls";
import { ShEmptyState } from "./feedback";
import { ShIcon } from "../icons";
import { IconTile, hasText } from "./sender-tile";

/** One notification of the center, as the caller words it. */
export interface ShNotification {
  /** Unique and stable; `onDismiss` receives it. */
  id: string;
  /** Who it is from, in the caller's ids; the sender filter compares it. */
  senderId: string;
  /** The sender's name. */
  sender: ReactNode;
  /** The sender's icon, drawn on a tile. */
  icon: ReactNode;
  /** Icon tile background (CSS color or gradient). */
  iconBg?: string;
  /** The heading; without text, the sender's name is the heading. */
  title?: ReactNode;
  /** The message. */
  body: ReactNode;
  /** The time, formatted by the caller. */
  time: ReactNode;
  /** Set when its toast was not shown: the caller's words, with the reason. */
  notShown?: ReactNode;
}

/** Props of {@link ShNotificationEntry}. */
export interface ShNotificationEntryProps extends Omit<ShNotification, "id" | "senderId"> {
  /** Called when the dismiss button is activated. */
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
  /** The sender's id, in the caller's ids. */
  id: string;
  /** The sender's name, shown on the chip. */
  label: ReactNode;
  /** Drawn on the chip; without it, no icon. */
  icon?: ReactNode;
  /** Icon tile background (a CSS color or gradient). */
  iconBg?: string;
  /** Accessible name of the remove action ("Show every sender"). */
  removeLabel: string;
}

/** Props of {@link ShNotificationList}. */
export interface ShNotificationListProps {
  /** In the order to show (usually newest first). */
  notifications: ReadonlyArray<ShNotification>;
  /** Shows only this sender's, with a chip that clears it through `onClearSender`. */
  sender?: ShNotificationSenderFilter | null;
  /** Called when the sender chip is removed; without it the chip has no remove button. */
  onClearSender?: () => void;
  /** Called with the id of the dismissed notification. */
  onDismiss: (id: string) => void;
  /** Accessible name of each dismiss button. */
  dismissLabel: string;
  /** Shown, with `emptyBody`, when no notification passes the filter. */
  emptyTitle?: ReactNode;
  /** Shown under `emptyTitle` when nothing passes the filter. */
  emptyBody?: ReactNode;
  /** Accessible name of the list. */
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
