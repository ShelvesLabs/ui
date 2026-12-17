import { ShIcon } from "@shelveslabs/ui";
import { ShAvatar, ShPersonHeader, ShPersonList, ShPersonRow } from "@shelveslabs/ui/people";
import type { ShPerson } from "@shelveslabs/ui/people";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

const PEOPLE: ShPerson[] = [
  { id: "ana", name: "Ana Lima", presence: "active", status: "In Tidewater" },
  { id: "bo", name: "Bo Reyes", presence: "online", status: "Online" },
  { id: "cy", name: "Cy Moreau", presence: "away", status: "Away" },
  {
    id: "eve",
    name: "Eve Sato",
    presence: "online",
    availability: "do-not-disturb",
    status: "Do not disturb",
    presenceText: "Online, do not disturb",
  },
  { id: "di", name: "Di Okafor", presence: "offline", status: "Last seen 2 days ago" },
];

const avatars = () => (
  <div style={{ display: "flex", gap: 16, alignItems: "flex-end" }}>
    <ShAvatar name="Ana Lima" presence="active" presenceText="In a game" size="lg" />
    <ShAvatar name="Bo Reyes" presence="online" presenceText="Online" size="md" />
    <ShAvatar name="Cy Moreau" presence="away" presenceText="Away" />
    <ShAvatar name="Di Okafor" presence="offline" presenceText="Offline" />
    <ShAvatar
      name="Eve Sato"
      presence="online"
      availability="do-not-disturb"
      presenceText="Online, do not disturb"
    />
    <ShAvatar name="Flo Grant" presence="unknown" />
  </div>
);

const rows = () => (
  <>
    {PEOPLE.map((person) => (
      <ShPersonRow
        key={person.id}
        person={person}
        onActivate={noop}
        after={person.id === "ana" ? <ShIcon name="bell" /> : undefined}
      />
    ))}
  </>
);

const list = (folded = false) => (
  <ShPersonList
    label="Friends"
    onToggle={folded ? noop : undefined}
    toggleLabel="Fold"
    groups={[
      { id: "playing", title: "In a game", people: PEOPLE.filter((_, at) => at === 0) },
      { id: "online", title: "Online", people: PEOPLE.filter((_, at) => at > 0 && at < 4) },
      {
        id: "offline",
        title: "Offline",
        people: PEOPLE.filter((_, at) => at > 3),
        collapsed: folded,
      },
      { id: "requests", title: "Requests", people: [], emptyText: "No requests" },
    ]}
  />
);

export const people: GalleryFamily = {
  id: "people",
  title: "people",
  summary:
    "People drawn from the plugin's own data, from `@shelveslabs/ui/people`: the library reads no account and asks nothing of the host. Presence always comes with words beside it; the tone only reinforces them.",
  entries: [
    {
      name: "ShAvatar",
      entry: "./people",
      client: "The client's avatar with a presence indicator",
      summary:
        "The photo, or the initials without one, on a square with a small radius of 22, 32, 40 or 64, with presence as a bar in its tone: the accent for online, green for active, dotted for away, nothing for offline or unknown. Do not disturb is a mark of its own on the corner, apart from the presence.",
      panels: [{ surface: "page", states: [{ label: "Sizes and presences", render: avatars }] }],
      examples: [
        {
          title: "Show a person's avatar",
          code: `import { ShAvatar } from "@shelveslabs/ui/people";

<ShAvatar name="Ana Lima" presence="active" presenceText="In a game" size="lg" />;`,
        },
      ],
    },
    {
      name: "ShPersonRow",
      entry: "./people",
      client: "The client's friend row",
      summary:
        "A focus stop per person: the avatar, the name in the presence tone, the plugin's status line and a part at the end. A, X and the menu button call the plugin's actions.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Presences", render: rows },
            { label: "Focused", focus: ".sh-person-row:nth-child(2)", render: rows },
          ],
        },
      ],
      examples: [
        {
          title: "List friends",
          code: `import { ShPersonRow } from "@shelveslabs/ui/people";

<ShPersonRow
  person={{ id: "ana", name: "Ana Lima", presence: "active", status: "In Tidewater" }}
  onActivate={openProfile}
/>;`,
        },
      ],
    },
    {
      name: "ShPersonList",
      entry: "./people",
      client: "The client's friends list",
      summary:
        "Groups in the plugin's order, each under a head with its title and count, in a vertical focus group. An empty group shows its empty text.",
      panels: [
        {
          surface: "sidecar",
          states: [
            { label: "Groups", render: () => list() },
            { label: "A group folded", render: () => list(true) },
          ],
        },
      ],
      examples: [
        {
          title: "Group friends by presence",
          code: `import { ShPersonList } from "@shelveslabs/ui/people";

<ShPersonList
  label="Friends"
  groups={[
    { id: "playing", title: "In a game", people: playing },
    { id: "offline", title: "Offline", people: offline, collapsed: !showOffline },
    { id: "requests", title: "Requests", people: [], emptyText: "No requests" },
  ]}
  onToggle={toggleGroup}
  toggleLabel="Fold"
/>;`,
        },
      ],
    },
    {
      name: "ShPersonHeader",
      entry: "./people",
      summary:
        "The head of a conversation, or of the user's own column with their presence: the avatar, the name in its tone and the status line over a band in that tone, square actions, and the count of unread messages elsewhere.",
      panels: [
        {
          surface: "sidecar",
          states: [
            {
              label: "The user",
              render: () => (
                <ShPersonHeader
                  person={{ id: "me", name: "Traveler", presence: "online", status: "Online" }}
                  onActivate={noop}
                  unread={3}
                  unreadLabel="3 unread"
                />
              ),
            },
            {
              label: "Someone else",
              render: () => (
                <ShPersonHeader
                  person={PEOPLE[0] as ShPerson}
                  actions={[
                    {
                      id: "close",
                      icon: <ShIcon name="close" />,
                      label: "Close",
                      onActivate: noop,
                    },
                  ]}
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Head the user's column",
          code: `import { ShPersonHeader } from "@shelveslabs/ui/people";

<ShPersonHeader
  person={{ id: "me", name: "Traveler", presence: "online", status: "Online" }}
  onActivate={openPresenceMenu}
  unread={unread}
  unreadLabel={\`\${unread} unread\`}
/>;`,
        },
      ],
    },
  ],
};
