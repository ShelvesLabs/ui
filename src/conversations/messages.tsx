import { useRef, useState } from "react";
import type { ReactNode } from "react";
import { ShButton } from "../controls";
import { ShFocusable, focusElement } from "../focus";
import { ShScrollArea } from "../page";
import { ShAvatar } from "../people";
import type { ShPerson } from "../people";
import { useSh } from "../provider";

/** A message as the plugin knows it; the library keeps no messages of its own, and every text,
 *  time and day comes already written. */
export interface ShMessage {
  /** Stable key of the message. */
  id: string;
  /** `system` is a note of the conversation itself, such as someone joining: no author. */
  direction: "received" | "sent" | "system";
  /** Who wrote it; a system note has none. */
  author?: ShPerson;
  /** When it was sent, in milliseconds since 1970: messages close in time share a head. */
  sent: number;
  /** The time as the row shows it ("9:41"). */
  time: string;
  /** The day as the line between days shows it ("Today"); a line goes before each new one. */
  day?: string;
  /** The message's text, or nodes the plugin draws in its place (links, emoji). */
  text?: ReactNode;
  /** Drawn under the text: an invitation, a picture, a link's card. */
  content?: ReactNode;
  /** A sent message on its way, sent, or not delivered. */
  delivery?: "pending" | "sent" | "failed";
  /** The delivery in words ("Not delivered"), shown beside the time. */
  deliveryText?: string;
}

/** Props of {@link ShMessageRow}. */
export interface ShMessageRowProps {
  /** The message the row shows. */
  message: ShMessage;
  /** Called on the options button (Y), such as a menu to copy the text or send it again. */
  onOptions?: () => void;
  /** Footer text of the options button. */
  optionsLabel?: string;
}

/** One message: a focus stop with its text, the plugin's content under it, the time, shown while
 *  it holds the focus, and the delivery. Assistive technology reads the author before the text. */
export function ShMessageRow(p: ShMessageRowProps) {
  const m = p.message;
  return (
    <ShFocusable
      className="sh-message"
      data-sh-id={m.id}
      data-sh-direction={m.direction}
      data-sh-delivery={m.delivery}
      focusable
      onOptions={p.onOptions}
      optionsLabel={p.optionsLabel}
    >
      {m.author ? <span className="sh-sr-only">{m.author.name}: </span> : null}
      <span className="sh-message__text">{m.text}</span>
      <time className="sh-message__time" dateTime={new Date(m.sent).toISOString()}>
        {m.time}
      </time>
      {m.deliveryText ? <span className="sh-message__delivery">{m.deliveryText}</span> : null}
      {m.content ? <div className="sh-message__content">{m.content}</div> : null}
    </ShFocusable>
  );
}

/** Older messages the plugin can still bring, shown as a button above the first one. */
export interface ShOlderMessages {
  /** The button's text ("Load earlier messages"). */
  label: ReactNode;
  /** Brings them: the plugin adds them to the start of `messages`, and the view keeps its place. */
  onLoad: () => void;
  /** While they come, the button's busy text ("Loading"). */
  busy?: string;
}

/** Props of {@link ShMessageList}. */
export interface ShMessageListProps {
  /** The messages, oldest first. */
  messages: ReadonlyArray<ShMessage>;
  /** Accessible name of the list. */
  label: string;
  /** Messages of one author this close in milliseconds share a head. @default 300000 */
  groupWithin?: number;
  /** The first message not read yet: a line in the warm tone goes before it. */
  newFrom?: string;
  /** The text of that line ("New messages"). */
  newLabel?: ReactNode;
  /** Messages before the first one in `messages`, brought by the plugin. */
  older?: ShOlderMessages;
  /** The text of the button that goes down to messages that came while reading further up
   *  ("3 new messages"); without it there is no such button. */
  jumpLabel?: (count: number) => string;
  /** Called on the options button (Y) of a message, with the message. */
  onOptions?: (message: ShMessage) => void;
  /** Footer text of the options button. */
  optionsLabel?: string;
}

const sameAuthor = (a: ShMessage, b: ShMessage) =>
  a.direction === b.direction && a.author?.id === b.author?.id;

// A head goes over the first message of an author's stretch: another author, another day, a long
// gap, a note of the conversation, or the line of what is new.
function startsHead(prev: ShMessage | undefined, m: ShMessage, p: ShMessageListProps) {
  if (!prev || m.direction === "system" || m.id === p.newFrom) return true;
  return (
    !sameAuthor(prev, m) || prev.day !== m.day || m.sent - prev.sent > (p.groupWithin ?? 300_000)
  );
}

function Head(p: { message: ShMessage }) {
  const { author } = p.message;
  if (!author) return null;
  return (
    <div
      className="sh-message-head"
      data-sh-direction={p.message.direction}
      data-sh-presence={author.presence}
      aria-hidden="true"
    >
      <ShAvatar
        name={author.name}
        src={author.avatar}
        presence={author.presence}
        size="xs"
        decorative
      />
      <span className="sh-message-head__name">{author.name}</span>
      <span className="sh-message-head__time">{p.message.time}</span>
    </div>
  );
}

function Breaks(p: { m: ShMessage; prev?: ShMessage; list: ShMessageListProps }) {
  const { m, prev, list } = p;
  const newDay = m.day !== undefined && m.day !== prev?.day;
  return (
    <>
      {newDay ? <div className="sh-message-break">{m.day}</div> : null}
      {m.id === list.newFrom ? (
        <div className="sh-message-break" data-sh-tone="new">
          {list.newLabel}
        </div>
      ) : null}
    </>
  );
}

// Each message is drawn by itself, keyed by its id, so a row keeps its focus while earlier messages
// come and the heads above it change.
function drawMessage(p: ShMessageListProps, m: ShMessage, at: number) {
  const prev = p.messages[at - 1];
  const options = p.onOptions;
  return [
    <Breaks key={`b-${m.id}`} m={m} prev={prev} list={p} />,
    startsHead(prev, m, p) ? <Head key={`h-${m.id}`} message={m} /> : null,
    <ShMessageRow
      key={m.id}
      message={m}
      onOptions={options && (() => options(m))}
      optionsLabel={p.optionsLabel}
    />,
  ];
}

// The messages that came below while the user read further up, counted from the last one there
// was when they left the end.
function useAway(messages: ReadonlyArray<ShMessage>) {
  const [leftAt, setLeftAt] = useState<string | null>(null);
  const last = messages[messages.length - 1]?.id;
  const onEndChange = (atEnd: boolean) => setLeftAt(atEnd ? null : (last ?? null));
  const from = leftAt === null ? -1 : messages.findIndex((m) => m.id === leftAt);
  const count = from < 0 ? 0 : messages.length - 1 - from;
  return { count, onEndChange };
}

function Older(p: { older?: ShOlderMessages }) {
  if (!p.older) return null;
  return (
    <ShButton onActivate={p.older.onLoad} busy={p.older.busy}>
      {p.older.label}
    </ShButton>
  );
}

/**
 * A conversation's messages, oldest first, that opens at its end and follows new ones while the
 * user is there. Read further up, the view stays put, and a button counts what came below; older
 * messages added on top keep the view and the focus where they were. A head with the avatar, the
 * name and the time opens each author's stretch, with lines between days and before the first
 * message not read yet. Each message is a focus stop.
 *
 * @example
 * <ShMessageList
 *   messages={messages}
 *   label="Messages with Ana"
 *   newFrom={firstUnread}
 *   newLabel="New messages"
 *   jumpLabel={(n) => `${n} new`}
 * />
 */
export function ShMessageList(p: ShMessageListProps) {
  const { ui } = useSh();
  const list = useRef<HTMLDivElement>(null);
  const { count, onEndChange } = useAway(p.messages);
  const jump = () => {
    const rows = list.current?.querySelectorAll(".sh-message");
    focusElement(ui, rows?.[rows.length - 1]);
  };
  return (
    <div className="sh-messages-view">
      <ShScrollArea
        className="sh-messages"
        anchor="end"
        startKey={p.messages[0]?.id}
        onEndChange={onEndChange}
        elementRef={list}
      >
        <ShFocusable
          className="sh-messages__log"
          role="log"
          aria-label={p.label}
          flow="vertical"
          focusWithin
        >
          <Older older={p.older} />
          {p.messages.flatMap((m, at) => drawMessage(p, m, at))}
        </ShFocusable>
      </ShScrollArea>
      {count > 0 && p.jumpLabel ? (
        <div className="sh-messages__jump">
          <ShButton onActivate={jump}>{p.jumpLabel(count)}</ShButton>
        </div>
      ) : null}
    </div>
  );
}
