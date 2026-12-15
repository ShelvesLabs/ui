import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShAvatar } from "../people";
import type { ShAvailability, ShPresence } from "../people";

/** What a conversation is with: one person, a group, a channel, or anything else. */
export type ShConversationKind = "direct" | "group" | "channel" | "other";

/** A conversation as the plugin knows it; every text is the plugin's, already written. */
export interface ShConversation {
  /** Stable key: rows, tabs and selection go by it. */
  id: string;
  /** What it is with; a direct one draws the person's presence. */
  kind: ShConversationKind;
  /** The person's or the group's name; the avatar's initials come from it. */
  title: string;
  /** Address of the picture. */
  avatar?: string;
  /** A direct conversation's person: the avatar's edge and the title's tone. */
  presence?: ShPresence;
  /** A direct conversation's person, while they ask not to be disturbed. */
  availability?: ShAvailability;
  /** Under the title when there is no last event, such as a channel's topic. */
  subtitle?: ReactNode;
  /** The last thing that happened, in the plugin's words ("Ana: see you there"). */
  last?: ReactNode;
  /** When that was, as the plugin writes it ("9:41", "Tue"). */
  time?: string;
  /** Messages not read yet. */
  unread?: number;
  /** What the unread count means for assistive technology ("3 unread"). */
  unreadText?: string;
  /** Marked with a star. */
  favorite?: boolean;
  /** Muted: its unread count is drawn without the warm tone. */
  muted?: boolean;
}

/** Props of {@link ShConversationRow}. */
export interface ShConversationRowProps {
  /** The conversation the row shows. */
  conversation: ShConversation;
  /** The open one: marked as current. */
  selected?: boolean;
  /** Called on A. */
  onActivate?: () => void;
  /** Called on the options button (Y), such as a menu to mute or leave. */
  onOptions?: () => void;
  /** Footer text of A. */
  okLabel?: string;
  /** Footer text of the options button. */
  optionsLabel?: string;
  /** Read by assistive technology for a favorite ("Favorite"). */
  favoriteLabel?: string;
  /** Read by assistive technology for a muted one ("Muted"). */
  mutedLabel?: string;
}

function Marks(p: ShConversationRowProps) {
  const c = p.conversation;
  return (
    <>
      {c.favorite ? (
        <span className="sh-conversation-row__mark" data-sh-mark="favorite">
          <span aria-hidden="true">★</span>
          <span className="sh-sr-only">{p.favoriteLabel}</span>
        </span>
      ) : null}
      {c.muted ? <span className="sh-sr-only">{p.mutedLabel}</span> : null}
    </>
  );
}

function Unread(p: { c: ShConversation }) {
  const { unread, unreadText } = p.c;
  if (!unread) return null;
  return (
    <span className="sh-conversation-row__unread" aria-label={unreadText}>
      {unread}
    </span>
  );
}

/** One conversation: the avatar, the title, the last event or the subtitle, the time and the
 *  unread count. The row is one focus stop. */
export function ShConversationRow(p: ShConversationRowProps) {
  const c = p.conversation;
  return (
    <ShFocusable
      className="sh-conversation-row"
      data-sh-id={c.id}
      data-sh-kind={c.kind}
      data-sh-presence={c.presence}
      data-sh-muted={c.muted || undefined}
      aria-current={p.selected || undefined}
      focusable
      onActivate={p.onActivate}
      onOptions={p.onOptions}
      okLabel={p.okLabel}
      optionsLabel={p.optionsLabel}
    >
      <ShAvatar
        name={c.title}
        src={c.avatar}
        presence={c.presence}
        availability={c.availability}
        decorative
      />
      <span className="sh-conversation-row__text">
        <span className="sh-conversation-row__top">
          <span className="sh-conversation-row__title">{c.title}</span>
          <Marks {...p} />
          {c.time ? <span className="sh-conversation-row__time">{c.time}</span> : null}
        </span>
        <span className="sh-conversation-row__last">{c.last ?? c.subtitle}</span>
      </span>
      <Unread c={c} />
    </ShFocusable>
  );
}

/** Props of {@link ShConversationList}. */
export interface ShConversationListProps
  extends Pick<
    ShConversationRowProps,
    "okLabel" | "optionsLabel" | "favoriteLabel" | "mutedLabel"
  > {
  /** In the order to show. */
  conversations: ReadonlyArray<ShConversation>;
  /** Accessible name of the list. */
  label: string;
  /** The `id` of the open conversation. */
  selected?: string;
  /** A on a row, with its `id`. */
  onSelect: (id: string) => void;
  /** The options button (Y) on a row, with its `id`. */
  onOptions?: (id: string) => void;
  /** Shown when there is no conversation. */
  emptyText?: ReactNode;
}

/** The conversations, one row each in the caller's order, kept by `id` as the list changes. */
export function ShConversationList(p: ShConversationListProps) {
  const { onOptions } = p;
  if (p.conversations.length === 0)
    return <div className="sh-conversation-list__empty">{p.emptyText}</div>;
  return (
    <ShFocusable className="sh-conversation-list" role="list" aria-label={p.label} flow="vertical">
      {p.conversations.map((c) => (
        <div key={c.id} role="listitem">
          <ShConversationRow
            conversation={c}
            selected={c.id === p.selected}
            onActivate={() => p.onSelect(c.id)}
            onOptions={onOptions && (() => onOptions(c.id))}
            okLabel={p.okLabel}
            optionsLabel={p.optionsLabel}
            favoriteLabel={p.favoriteLabel}
            mutedLabel={p.mutedLabel}
          />
        </div>
      ))}
    </ShFocusable>
  );
}
