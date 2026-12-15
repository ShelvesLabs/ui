import { useState } from "react";
import type { ReactNode } from "react";
import {
  ShIcon,
  ShListDetail,
  ShSidecarColumn,
  ShSidecarPanel,
  ShSidecarTabs,
} from "@shelveslabs/ui";
import type { ShColumnArea, ShColumnSpace } from "@shelveslabs/ui";
import {
  ShComposer,
  ShConversationList,
  ShConversationTabs,
  ShMessageList,
  ShTypingNote,
} from "@shelveslabs/ui/conversations";
import type { ShConversation, ShMessage } from "@shelveslabs/ui/conversations";
import { ShAvatar, ShPersonHeader, ShPersonList } from "@shelveslabs/ui/people";
import type { ShPerson } from "@shelveslabs/ui/people";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

const ANA: ShPerson = {
  id: "ana",
  name: "Ana Lima",
  presence: "active",
  status: "In Tidewater",
  presenceText: "In a game",
};
const BO: ShPerson = { id: "bo", name: "Bo Reyes", presence: "online", status: "Online" };
const CY: ShPerson = {
  id: "cy",
  name: "Cy Moreau",
  presence: "online",
  availability: "do-not-disturb",
  status: "Do not disturb",
};
const DI: ShPerson = {
  id: "di",
  name: "Di Okafor",
  presence: "offline",
  status: "Last seen 2 days ago",
};
const ME: ShPerson = { id: "me", name: "Traveler", presence: "online", status: "Online" };

const CHATS: ShConversation[] = [
  {
    id: "ana",
    kind: "direct",
    title: "Ana Lima",
    presence: "active",
    last: "Hello, traveler",
    time: "9:41",
    unread: 2,
    unreadText: "2 unread",
    favorite: true,
  },
  {
    id: "camp",
    kind: "group",
    title: "Campfire",
    last: "Bo: see you at the lighthouse",
    time: "Tue",
    unread: 5,
    muted: true,
  },
  { id: "news", kind: "channel", title: "Harbor news", subtitle: "Weekly notes", time: "Mon" },
];

const MIN = 60_000;
const said = (id: string, at: number, text: string, author = ANA): ShMessage => ({
  id,
  direction: author === ME ? "sent" : "received",
  author,
  sent: at * MIN,
  time: `9:${String(20 + at).padStart(2, "0")}`,
  day: "Today",
  text,
});

const MESSAGES: ShMessage[] = [
  said("1", 0, "Are you still at the harbor?"),
  said("2", 1, "The ferry leaves soon"),
  { ...said("3", 3, "On my way", ME), delivery: "sent" },
  { id: "4", direction: "system", sent: 4 * MIN, time: "9:24", day: "Today", text: "Bo joined" },
  said("5", 21, "Hello, traveler"),
  { ...said("6", 22, "Saving a seat", ME), delivery: "pending", deliveryText: "Sending" },
];

const conversationList = () => (
  <ShConversationList
    conversations={CHATS}
    label="Chats"
    selected="ana"
    onSelect={noop}
    favoriteLabel="Favorite"
    mutedLabel="Muted"
  />
);

const messageList = () => (
  <div style={{ display: "flex", flexDirection: "column", height: 300 }}>
    <ShMessageList
      messages={MESSAGES}
      label="Messages with Ana Lima"
      newFrom="5"
      newLabel="New messages"
      older={{ label: "Earlier messages", onLoad: noop }}
    />
    <ShTypingNote text="Ana Lima is typing…" />
  </div>
);

const composer = (value = "", busy = false) => (
  <ShComposer
    value={value}
    onChange={noop}
    onSend={noop}
    label="Message to Ana Lima"
    sendLabel="Send"
    placeholder="Write a message"
    lines={4}
    busy={busy}
  />
);

const conversationTabs = () => (
  <ShConversationTabs
    conversations={CHATS}
    active="ana"
    onChange={noop}
    onClose={noop}
    closeLabel="Close chat"
    ariaLabel="Open chats"
  />
);

const conversation = () => (
  <ShSidecarPanel header={<ShPersonHeader person={ANA} />} tabs={conversationTabs()}>
    {messageList()}
    {composer("See you")}
  </ShSidecarPanel>
);

const friends = () => (
  <ShPersonList
    label="Friends"
    groups={[
      { id: "playing", title: "In a game", people: [ANA] },
      { id: "online", title: "Online", people: [BO, CY] },
      { id: "offline", title: "Offline", people: [DI], collapsed: true },
    ]}
    onToggle={noop}
  />
);

const friendTabs = () => (
  <ShSidecarTabs
    variant="icons"
    tabs={[
      { id: "friends", label: "Friends", icon: <ShAvatar name="Friends" size="xs" decorative /> },
      { id: "chats", label: "Chats", icon: <ShIcon name="bell" />, count: 7 },
    ]}
    active="friends"
    onChange={noop}
    ariaLabel="Friends and chats"
  />
);

/** Friends, then the open conversation beside them when the box is wide enough. */
export const friendsAndChat = (open = true) => (
  <ShSidecarPanel header={<ShPersonHeader person={ME} unread={7} />} tabs={friendTabs()}>
    <ShListDetail
      list={friends()}
      detail={open ? conversation() : undefined}
      placeholder={<p>Choose a friend</p>}
      onBack={noop}
      backTo="ana"
    />
  </ShSidecarPanel>
);

// The column needs a box in a document; here the box is the sample, which keeps it inside and
// follows the sample's own size.
function stageSpace() {
  let area: ShColumnArea | null = null;
  const listeners = new Set<() => void>();
  const measure = (el: HTMLElement) => {
    area = { document: el.ownerDocument, left: 0, width: el.clientWidth, height: el.clientHeight };
    for (const listener of listeners) listener();
  };
  const space: ShColumnSpace = {
    area: () => area,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const attach = (el: HTMLDivElement | null) => {
    if (!el) return undefined;
    measure(el);
    const Sizes = el.ownerDocument.defaultView?.ResizeObserver;
    const sizes = Sizes && new Sizes(() => measure(el));
    sizes?.observe(el);
    return () => sizes?.disconnect();
  };
  return { space, attach };
}

function ColumnStage(p: { children: ReactNode }) {
  const [{ space, attach }] = useState(stageSpace);
  return (
    <div className="gallery-overlay-stage" inert ref={attach}>
      <ShSidecarColumn space={space} label="Friends" onClose={noop} focusIn={false}>
        {p.children}
      </ShSidecarColumn>
    </div>
  );
}

/** The column in a box that follows the sample's size, holding friends and a conversation. */
export const column = () => <ColumnStage>{friendsAndChat()}</ColumnStage>;

export const conversations: GalleryFamily = {
  id: "conversations",
  title: "conversations",
  summary:
    "Conversations drawn from the plugin's own data, from `@shelveslabs/ui/conversations`: the library sends, stores and fetches nothing, keeps no timers, and writes no text, time or date of its own.",
  entries: [
    {
      name: "ShConversationList",
      with: ["ShConversationRow"],
      entry: "./conversations",
      summary:
        "One row per conversation, kept by its id: the avatar, the title, the last event or the subtitle, the time and the unread count, a star for a favorite and a calm count while muted. The open one is marked; A and the options button call the plugin with the id.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Conversations", render: conversationList },
            {
              label: "Focused",
              focus: ".sh-conversation-row[data-sh-id='camp']",
              render: conversationList,
            },
            {
              label: "Empty",
              render: () => (
                <ShConversationList
                  conversations={[]}
                  label="Chats"
                  onSelect={noop}
                  emptyText="No conversations yet"
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "List the conversations",
          code: `import { ShConversationList } from "@shelveslabs/ui/conversations";

<ShConversationList
  conversations={chats}
  label="Chats"
  selected={open}
  onSelect={setOpen}
  emptyText="No conversations yet"
/>;`,
        },
        {
          title: "One row on its own",
          code: `import { ShConversationRow } from "@shelveslabs/ui/conversations";

<ShConversationRow conversation={chat} onActivate={() => open(chat.id)} />;`,
        },
      ],
    },
    {
      name: "ShMessageList",
      with: ["ShMessageRow", "ShTypingNote"],
      entry: "./conversations",
      summary:
        "The messages, oldest first, opening at the end and following new ones only while the user is there; read further up, a button counts what came. Older ones brought on top keep the view and the focus. Each author's stretch opens with a head; lines go between the plugin's days and before the first unread message; sent messages show their delivery; notes of the conversation have no author.",
      panels: [{ surface: "sidecar", states: [{ label: "A conversation", render: messageList }] }],
      examples: [
        {
          title: "Show a conversation",
          code: `import { ShMessageList, ShTypingNote } from "@shelveslabs/ui/conversations";

<ShMessageList
  messages={messages}
  label="Messages with Ana Lima"
  newFrom={firstUnread}
  newLabel="New messages"
  older={{ label: "Earlier messages", onLoad: loadEarlier }}
  jumpLabel={(count) => \`\${count} new\`}
/>
<ShTypingNote text={typing ? "Ana Lima is typing…" : undefined} />;`,
        },
        {
          title: "One message on its own",
          code: `import { ShMessageRow } from "@shelveslabs/ui/conversations";

<ShMessageRow message={message} onOptions={() => openMenu(message.id)} />;`,
        },
      ],
    },
    {
      name: "ShComposer",
      entry: "./conversations",
      summary:
        "The field a message is written in: A brings up the keyboard, Enter or the button sends, Shift+Enter starts a line, up to the lines the plugin allows. While busy the text can still be written; the plugin's reply and attachment parts go above and before it.",
      panels: [
        {
          surface: "sidecar",
          states: [
            { label: "Empty", render: () => composer() },
            { label: "Written", render: () => composer("See you at the lighthouse") },
            { label: "Sending", render: () => composer("See you", true) },
          ],
        },
      ],
      examples: [
        {
          title: "Write and send",
          code: `import { ShComposer } from "@shelveslabs/ui/conversations";

<ShComposer
  value={draft}
  onChange={setDraft}
  onSend={send}
  label="Message to Ana Lima"
  sendLabel="Send"
  lines={4}
  busy={sending}
/>;`,
        },
      ],
    },
    {
      name: "ShConversationTabs",
      entry: "./conversations",
      summary:
        "The open conversations as the sidecar's tabs, each with its avatar, title and unread count, closed by X or its mark.",
      panels: [
        {
          surface: "sidecar",
          states: [
            { label: "Open conversations", render: conversationTabs },
            { label: "In a panel", render: conversation },
          ],
        },
      ],
      examples: [
        {
          title: "Tabs of the open conversations",
          code: `import { ShConversationTabs } from "@shelveslabs/ui/conversations";

<ShConversationTabs
  conversations={open}
  active={current}
  onChange={setCurrent}
  onClose={close}
  closeLabel="Close chat"
/>;`,
        },
      ],
    },
  ],
};
