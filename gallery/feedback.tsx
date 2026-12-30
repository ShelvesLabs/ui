import type { CSSProperties, ReactNode } from "react";
import { ShErrorGuard, ShSkeleton, ShVerdict } from "@shelveslabs/ui";
import {
  ShBadge,
  ShBanner,
  ShButton,
  ShCount,
  ShDot,
  ShEmptyState,
  ShIcon,
  ShKeyValue,
  ShLoading,
  ShLogLine,
  ShNote,
  ShLogView,
  ShModal,
  ShNoticeList,
  ShNoticeRow,
  ShNotificationList,
  ShOverlayCard,
  ShProgress,
  ShRow,
  ShSpinner,
  ShStatusLine,
  ShTag,
  ShToast,
  ShToastStack,
} from "@shelveslabs/ui";
import type { ShLogEntry, ShState } from "@shelveslabs/ui";
import type { ShNotification, ShNotificationListProps } from "@shelveslabs/ui";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

// Throws on every draw, to show the guard's box.
function Broken(): never {
  throw new Error("sample failure");
}

const notifications: ShNotification[] = [
  {
    id: "1",
    senderId: "weather",
    sender: "Weather Station",
    icon: <ShIcon name="sliders" />,
    iconBg: "#2f6fd6",
    title: "Rain at 4 PM",
    body: "Take the umbrella: 80 % chance of rain this afternoon.",
    time: "2 min ago",
  },
  {
    id: "2",
    senderId: "plugins",
    sender: "Plugins",
    icon: <ShIcon name="download" />,
    iconBg: "#3d4450",
    title: "Lantern 2.1 installed",
    body: "It restarts the next time you open its tab.",
    time: "1 h ago",
    notShown: "Its toast was not shown: a game was open.",
  },
];

const longTitled: ShNotification = {
  ...notifications[0],
  id: "3",
  title: "Storm warning for the whole afternoon, the evening and the night ahead",
  body: "Heavy rain from 2 PM, with wind. The forecast is checked again every hour.",
};

const busy: ShNotification = {
  id: "4",
  senderId: "hub",
  sender: "Lantern",
  icon: <ShIcon name="sliders" />,
  iconBg: "#3d4450",
  title: "Lantern: its backend is not answering",
  body: "New calls to it are refused. Restart it if it does not come back.",
  time: "Now",
  actions: [{ id: "restart", label: "Restart" }],
};

const center = (extra: Partial<ShNotificationListProps> = {}) => (
  <ShNotificationList
    notifications={notifications}
    onDismiss={noop}
    dismissLabel="Dismiss"
    ariaLabel="Notifications"
    {...extra}
  />
);

// A game's art drawn in place, for a notice about that game.
const gameArt = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="#3a6ea5"/><stop offset="1" stop-color="#11161d"/></linearGradient></defs><rect width="1" height="1" fill="url(#g)"/></svg>`,
)}`;

const unreadNotice = () => (
  <ShNoticeRow
    media={<img src={gameArt} alt="" />}
    title="Tidewater left the shelf"
    body="It no longer matches the shelf's rules."
    time="2 h"
    unread
    unreadLabel="Unread"
    actions={[{ label: "Open shelf", onActivate: noop }]}
    onActivate={noop}
    onDelete={noop}
    deleteLabel="Delete"
  />
);

const readNotice = () => (
  <ShNoticeRow
    media={<ShIcon name="download" />}
    title="Shelves restored"
    body="The backup from yesterday is back."
    time="1 d"
    onDelete={noop}
    deleteLabel="Delete"
  />
);

const notices = () => (
  <ShNoticeList label="Shelf notices" onDeleteAll={noop} deleteAllLabel="Delete all">
    {unreadNotice()}
    {readNotice()}
  </ShNoticeList>
);

// A row is a list item, so a lone one goes in a list without the delete-all button.
const alone = (row: () => ReactNode) => () => (
  <ShNoticeList label="Shelf notices">{row()}</ShNoticeList>
);

const banner = (state: ShState | "info", title: string, body: string, action?: string) => (
  <ShBanner
    state={state}
    title={title}
    action={action ? { label: action, onActivate: noop } : undefined}
  >
    {body}
  </ShBanner>
);

const refusal = () => (
  <ShModal title="Edit session" onCancel={noop}>
    <ShRow label="Starts at 21:10" onActivate={noop} />
    <ShRow label="Ends at 20:40" onActivate={noop} />
    {banner("danger", "It ends before it starts", "Change one of the two to save.")}
  </ShModal>
);

const keyValues = () => (
  <ShKeyValue
    ariaLabel="Status"
    items={[
      { key: "version", label: "Version", value: "1.2.0" },
      { key: "process", label: "Process", value: "4182" },
      { key: "started", label: "Started", value: "12:04" },
      { key: "frame", label: "Frame time", value: "41 ms", tone: "danger" },
    ]}
  />
);

const empty = () => (
  <ShEmptyState
    icon={<ShIcon name="bell" />}
    title="No notifications"
    body="What plugins tell you shows up here."
    action={{ label: "Open settings", onActivate: noop }}
  />
);

const lines: ShLogEntry[] = [
  { id: "1", level: "info", source: "backend", message: "Forecast refreshed", time: "12:04:31" },
  { id: "2", level: "warning", source: "frontend", message: "Slow frame: 48 ms", time: "12:04:35" },
  {
    id: "3",
    level: "error",
    source: "backend",
    message: "get_sync_folder failed",
    time: "12:04:40",
    detail: {
      summary: "get_sync_folder failed after 3 ms",
      fields: [
        { key: "plugin", label: "plugin", value: "Weather Station 1.2.0" },
        { key: "at", label: "at", value: "sync.py:88" },
        { key: "effect", label: "effect", value: "Saved places do not sync" },
      ],
    },
  },
  { id: "4", level: "debug", source: "host", message: "Tab shown", time: "12:04:41" },
];

const logLine = (at: number, expanded = false) => {
  const e = lines[at];
  return (
    <ShLogLine
      level={e.level}
      source={e.source}
      message={e.message}
      time={e.time}
      detail={e.detail}
      expanded={expanded}
      onToggle={noop}
      actions={
        expanded ? (
          <>
            <ShButton onActivate={noop}>Copy entry</ShButton>
            <ShButton onActivate={noop}>Show only errors</ShButton>
          </>
        ) : undefined
      }
    />
  );
};

const logView = () => (
  <ShLogView
    entries={lines}
    levelOptions={[
      { value: "all", label: "All levels" },
      { value: "problems", label: "Warnings and errors", match: ["warning", "error"] },
    ]}
    level="all"
    onLevelChange={noop}
    sourceOptions={[{ value: "all", label: "All sources" }]}
    source="all"
    onSourceChange={noop}
    levelMenuTitle="Level"
    sourceMenuTitle="Source"
    scope={{ id: "weather", label: "Weather Station", removeLabel: "Show every plugin" }}
    onClearScope={noop}
    countText={(shown) => `${shown} lines · live`}
    ariaLabel="Logs"
  />
);

export const feedback: GalleryFamily = {
  id: "feedback",
  title: "feedback",
  summary:
    "State and feedback: loading and progress, notices, status lines, read-only pairs, tags and badges, toasts, notifications and logs. State is never colour alone: there is always text, and the dot changes shape.",
  entries: [
    {
      name: "ShSpinner",
      client: "the client's loading indicator",
      entry: ".",
      summary:
        "A loading ring that spins with CSS alone and stops with its arc in view under reduced motion. With `label` it is announced as a progress bar; `size` is xs, sm, md or lg.",
      panels: [
        {
          surface: "inline",
          states: [
            {
              label: "Four sizes",
              render: () => (
                <div className="gallery-line">
                  <ShSpinner size="xs" />
                  <ShSpinner size="sm" />
                  <ShSpinner label="Loading" />
                  <ShSpinner size="lg" />
                </div>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show that something is loading",
          code: `import { ShSpinner } from "@shelveslabs/ui";

<ShSpinner label="Loading" />;`,
        },
        { title: "Small spinner beside a label", code: `<ShSpinner size="sm" />` },
      ],
    },
    {
      name: "ShLoading",
      entry: ".",
      summary:
        "What a panel or page shows while its content is on its way: a small loading ring and its text, in dim text with room around it, announced as a status.",
      panels: [
        {
          surface: "qam",
          states: [{ label: "Loading", render: () => <ShLoading label="Loading" /> }],
        },
      ],
      examples: [
        {
          title: "Show a panel's content on its way",
          code: `import { ShLoading } from "@shelveslabs/ui";

if (!data) return <ShLoading label="Loading" />;`,
        },
      ],
    },
    {
      name: "ShNote",
      entry: ".",
      summary:
        "A short line of quiet text. As a note it is small and dim, inset like a row's text, with an optional icon before it; `hint` is the line under a page's title, with no inset; `empty` is a short list's line when it has nothing, in faint italics. `center` centers it and `lines` ends it in an ellipsis past that many lines. `inline` draws it as a span inside a row's description, with no inset.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Note", render: () => <ShNote>Kept on this device only.</ShNote> },
            {
              label: "With an icon",
              render: () => (
                <ShNote icon={<ShIcon name="eye-off" />}>Hidden games stay out of search.</ShNote>
              ),
            },
            { label: "Empty", render: () => <ShNote kind="empty">No shelves yet</ShNote> },
            {
              label: "In a row's description",
              render: () => (
                <ShRow
                  label="Cards"
                  description={
                    <>
                      Shown on the Home. <ShNote inline>Kept on this device only.</ShNote>
                    </>
                  }
                />
              ),
            },
          ],
        },
        {
          surface: "page",
          states: [
            {
              label: "Hint under a title",
              render: () => <ShNote kind="hint">Copies of your settings, newest first.</ShNote>,
            },
            {
              label: "Two lines at most",
              render: () => (
                <ShNote lines={2}>
                  A long description of a session that goes on past the space two lines give it, so
                  the end is cut and an ellipsis shows where the rest would be.
                </ShNote>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Say something quietly",
          code: `import { ShNote } from "@shelveslabs/ui";

<ShNote>Kept on this device only.</ShNote>;
<ShNote kind="empty">No shelves yet</ShNote>;`,
        },
      ],
    },
    {
      name: "ShProgress",
      client: "the client's progress bar",
      entry: ".",
      summary:
        'A progress bar that is determinate with a `value` and indeterminate without one. `valueText` says the progress in words ("3 of 10"), `status` writes the operation in small capitals above the bar and `timeLeft` the time that remains, at the end of the line.',
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Determinate",
              inset: true,
              render: () => <ShProgress label="Installing" value={45} />,
            },
            {
              label: "Indeterminate",
              inset: true,
              render: () => <ShProgress label="Checking" />,
            },
            {
              label: "With status and time left",
              inset: true,
              render: () => (
                <ShProgress
                  label="Downloading"
                  status="Downloading"
                  timeLeft="2 min left"
                  value={45}
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Progress with a known value",
          code: `import { ShProgress } from "@shelveslabs/ui";

<ShProgress label="Installing" value={45} valueText="45 of 100 MB" />;`,
        },
        {
          title: "Indeterminate, with status and time left",
          code: `<ShProgress label="Downloading" status="Downloading" timeLeft="2 min left" />;`,
        },
      ],
    },
    {
      name: "ShBanner",
      client: "the client's notice box",
      entry: ".",
      summary:
        "A notice or problem strip with the three things every problem screen has: what happened (the title), what was already done (the body) and one main action. The tone colours the border and the background, and an optional icon at the start takes the tone's colour.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Information",
              render: () => banner("info", "Restart to update", "The new version is downloaded."),
            },
            {
              label: "Success",
              render: () => banner("ok", "Settings restored", "From the copy of Nov 17."),
            },
            {
              label: "Warning",
              render: () => banner("warning", "Shared area", "Clock Overlay also draws there."),
            },
            {
              label: "Error, with action",
              render: () =>
                banner("danger", "Backend stopped", "It was restarted twice.", "Try again"),
            },
            {
              label: "Neutral",
              render: () => banner("off", "Turned off", "Turned off in the plugin list."),
            },
            {
              label: "With icon",
              render: () => (
                <ShBanner
                  state="warning"
                  icon={<ShIcon name="bell" />}
                  title="Shared area"
                  action={{ label: "Open", onActivate: noop }}
                >
                  Clock Overlay also draws there.
                </ShBanner>
              ),
            },
          ],
        },
        {
          surface: "modal",
          states: [{ label: "In a dialog, under its rows", render: refusal }],
        },
      ],
      examples: [
        {
          title: "Tell what happened and offer one action",
          code: `import { ShBanner } from "@shelveslabs/ui";

<ShBanner
  state="danger"
  title="Backend stopped"
  action={{ label: "Try again", onActivate: restart }}
>
  It was restarted twice.
</ShBanner>;`,
        },
        {
          title: "Information with an icon",
          code: `import { ShIcon } from "@shelveslabs/ui";

<ShBanner state="info" icon={<ShIcon name="bell" />} title="Restart to update" />;`,
        },
      ],
    },
    {
      name: "ShCount",
      client: "the client's count",
      entry: ".",
      summary:
        "A pill count for section totals and unread numbers, neutral or in the accent tone. In a sidecar tab it sits in the pill like the client's grey number.",
      panels: [
        {
          surface: "inline",
          states: [
            {
              label: "Neutral and accent",
              render: () => (
                <div className="gallery-line">
                  <ShCount value={4} label="4 plugins" />
                  <ShCount value={12} tone="accent" label="12 unread" />
                </div>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Count of a section",
          code: `import { ShCount } from "@shelveslabs/ui";

<ShCount value={12} tone="accent" label="12 unread" />;`,
        },
      ],
    },
    {
      name: "ShToast",
      with: ["ShToastStack"],
      client: "the client's toast",
      entry: ".",
      summary:
        "A toast drawn like the client's and inert: no focus, no action, and the pointer goes through it. It shows the sender's icon, the title on one line (cut with an ellipsis when it does not fit) and the body on up to three. With `frame`, the box of the client's own toast as the host gives it, the toast takes that size exactly and the body the lines left. `ShToastStack` is a polite live region with the oldest toast on top.",
      panels: [
        {
          surface: "inline",
          states: [
            {
              label: "In the client's toast box",
              render: () => (
                <ShToast
                  icon={<ShIcon name="sliders" />}
                  iconBg="#2f6fd6"
                  sender="Weather Station"
                  title="Rain at 4 PM"
                  body="Take the umbrella: 80 % chance of rain this afternoon, and wind after six."
                  frame={{ width: 300, height: 80 }}
                />
              ),
            },
            {
              label: "Stack",
              render: () => (
                <ShToastStack>
                  <ShToast
                    icon={<ShIcon name="sliders" />}
                    iconBg="#2f6fd6"
                    sender="Weather Station"
                    title="Rain at 4 PM"
                    body="Take the umbrella: 80 % chance of rain this afternoon."
                  />
                  <ShToast
                    icon={<ShIcon name="download" />}
                    iconBg="#3d4450"
                    sender="Plugins"
                    body="Lantern 2.1 installed. It restarts the next time you open its tab."
                  />
                </ShToastStack>
              ),
            },
            {
              label: "Title that does not fit",
              render: () => (
                <ShToastStack>
                  <ShToast
                    icon={<ShIcon name="sliders" />}
                    iconBg="#2f6fd6"
                    sender="Weather Station"
                    title="Storm warning for the whole afternoon and the evening"
                    body="Heavy rain from 2 PM, with wind. The forecast is checked again every hour."
                  />
                </ShToastStack>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show a toast in a stack",
          code: `import { ShIcon, ShToast, ShToastStack } from "@shelveslabs/ui";

<ShToastStack>
  <ShToast
    icon={<ShIcon name="bell" />}
    sender="Weather Station"
    title="Rain at 4 PM"
    body="Take the umbrella."
  />
</ShToastStack>;`,
        },
      ],
    },
    {
      name: "ShNotificationList",
      with: ["ShNotificationEntry"],
      client: "the client's notification item and its time stamp",
      entry: ".",
      summary:
        "The notification centre: a chip for the sender while filtered, and the entries (icon, title, body, sender and time, the note of a toast that was not shown, the dismiss button), each one a focus stop; with none, the empty state. An entry's actions take a line of their own under it, and the dismiss button stays beside the text. An entry's title stays on one line, cut with an ellipsis when it does not fit, like the client's item; the body stays whole.",
      panels: [
        {
          surface: "sidecar",
          states: [
            { label: "Entries", render: () => center() },
            {
              label: "Focus on an entry",
              focus: ".sh-notification:first-child .sh-notification__main",
              render: () => center(),
            },
            {
              label: "Title that does not fit",
              render: () => center({ notifications: [longTitled] }),
            },
            {
              label: "With an action",
              render: () => center({ notifications: [busy, ...notifications], onAction: noop }),
            },
            {
              label: "Title that does not fit, focused",
              focus: ".sh-notification__main",
              render: () => center({ notifications: [longTitled] }),
            },
            {
              label: "Filtered by sender",
              render: () =>
                center({
                  sender: {
                    id: "weather",
                    label: "Weather Station",
                    removeLabel: "Show every plugin",
                  },
                  onClearSender: noop,
                }),
            },
            {
              label: "Empty",
              render: () =>
                center({
                  notifications: [],
                  emptyTitle: "No notifications",
                  emptyBody: "What plugins tell you shows up here.",
                }),
            },
          ],
        },
      ],
      examples: [
        {
          title: "List notifications with a dismiss button",
          code: `import { ShNotificationList } from "@shelveslabs/ui";

<ShNotificationList
  notifications={notifications}
  onDismiss={remove}
  dismissLabel="Dismiss"
  emptyTitle="No notifications"
  ariaLabel="Notifications"
/>;`,
        },
        {
          title: "Draw one entry",
          code: `import { ShIcon, ShNotificationEntry } from "@shelveslabs/ui";

<ShNotificationEntry
  icon={<ShIcon name="download" />}
  sender="Weather Station"
  body="The forecast was updated."
  time="2 min ago"
  onDismiss={remove}
  dismissLabel="Dismiss"
/>;`,
        },
      ],
    },
    {
      name: "ShNoticeList",
      with: ["ShNoticeRow"],
      client: "the client's notification item",
      entry: ".",
      summary:
        "A plugin's notices as the client lists its own: the sender's icon or the art of the game the notice is about, the title with the small time at the end, the body, an unread dot when asked, the notice's own actions and a delete button (X deletes too). `ShNoticeList` stacks the rows and adds a delete-all button when the plugin offers one.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "List with delete all", render: notices },
            { label: "Unread, with art and action", render: alone(unreadNotice) },
            { label: "Read, with icon", render: alone(readNotice) },
            {
              label: "Focus on the notice",
              focus: ".sh-notice__main",
              render: alone(unreadNotice),
            },
            {
              label: "Focus on delete",
              focus: ".sh-notice__top > .sh-circle-btn",
              render: alone(unreadNotice),
            },
          ],
        },
      ],
      examples: [
        {
          title: "List a plugin's notices",
          code: `import { ShIcon, ShNoticeList, ShNoticeRow } from "@shelveslabs/ui";

<ShNoticeList label="Notices" onDeleteAll={removeAll} deleteAllLabel="Delete all">
  <ShNoticeRow
    media={<ShIcon name="download" />}
    title="Backup restored"
    body="The copy from yesterday is back."
    time="1 d"
    unread
    unreadLabel="Unread"
    onDelete={remove}
    deleteLabel="Delete"
  />
</ShNoticeList>;`,
        },
      ],
    },
    {
      name: "ShStatusLine",
      entry: ".",
      summary:
        "A dot and the state in words, a detail line and an action at the end; the state text is the dot's tooltip.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Ok, with action",
              inset: true,
              render: () => (
                <ShStatusLine
                  state="ok"
                  label="Up to date"
                  detail="Checked 23 min ago"
                  action={
                    <ShButton
                      shape="square"
                      icon={<ShIcon name="refresh" />}
                      ariaLabel="Check now"
                      onActivate={noop}
                    />
                  }
                />
              ),
            },
            {
              label: "Warning, error and off",
              inset: true,
              render: () => (
                <div className="gallery-stack">
                  <ShStatusLine state="warning" label="Update ready" detail="2.1.0" />
                  <ShStatusLine state="danger" label="Backend stopped" />
                  <ShStatusLine state="off" label="Turned off" />
                </div>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "State in words with a detail",
          code: `import { ShStatusLine } from "@shelveslabs/ui";

<ShStatusLine state="ok" label="Up to date" detail="Checked 23 min ago" />;`,
        },
      ],
    },
    {
      name: "ShKeyValue",
      entry: ".",
      summary:
        "Read-only pairs with the value in monospace, which can carry a tone, such as a reading above or below a limit. Each pair is a focus stop, so a long list scrolls with the D-pad.",
      panels: [
        {
          surface: "sidecar",
          states: [
            { label: "Pairs", render: keyValues },
            { label: "Focused", focus: ".sh-kv__row:nth-child(2)", render: keyValues },
          ],
        },
      ],
      examples: [
        {
          title: "Read-only values",
          code: `import { ShKeyValue } from "@shelveslabs/ui";

<ShKeyValue
  ariaLabel="Status"
  items={[
    { key: "version", label: "Version", value: "1.2.0" },
    { key: "frame", label: "Frame time", value: "41 ms", tone: "danger" },
  ]}
/>;`,
        },
      ],
    },
    {
      name: "ShTag",
      entry: ".",
      summary:
        "A kind label in tones named for their meaning (neutral, accent, info, ok, warning, danger); the text is the meaning and the colour only backs it. Each plugin maps its own kinds to these tones.",
      panels: [
        {
          surface: "inline",
          states: [
            {
              label: "Tones",
              render: () => (
                <div className="gallery-line">
                  <ShTag label="Custom" />
                  <ShTag label="Library" tone="accent" />
                  <ShTag label="Smart" tone="info" />
                  <ShTag label="Now" tone="ok" />
                  <ShTag label="Experimental" tone="warning" />
                  <ShTag label="Broken" tone="danger" />
                </div>
              ),
            },
            {
              label: "Filled, with and without its colors",
              render: () => (
                <div className="gallery-line">
                  <ShTag label="Event" />
                  <ShTag label="Event" filled />
                  <span
                    style={
                      { "--sh-tag-fill": "#3b6c9a", "--sh-tag-fill-text": "#fff" } as CSSProperties
                    }
                  >
                    <ShTag label="Event" filled />
                  </span>
                </div>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Label a kind with a tone",
          code: `import { ShTag } from "@shelveslabs/ui";

<ShTag label="Experimental" tone="warning" />;`,
        },
        {
          title: "Give one tag colors of its own",
          code: `import { ShProvider, ShTag } from "@shelveslabs/ui";

<ShProvider pluginId="my-plugin" style={{ "--sh-tag-fill": "#3b6c9a", "--sh-tag-fill-text": "#fff" }}>
  <ShTag label="Event" filled />
  <ShTag label="New" />
</ShProvider>;`,
        },
      ],
    },
    {
      name: "ShBadge",
      entry: ".",
      summary:
        "A compatibility and trust badge, one tone per kind: native, extension, system, verified, community, unverified and factory. The extension badge carries a label and, in `title`, the name of the format extension that handles the package.",
      panels: [
        {
          surface: "inline",
          states: [
            {
              label: "Kinds",
              render: () => (
                <div className="gallery-line">
                  <ShBadge kind="native" label="Native" />
                  <ShBadge kind="extension" label="Format" title="Example Format" />
                  <ShBadge kind="system" label="System" />
                  <ShBadge kind="verified" label="Verified" />
                  <ShBadge kind="community" label="Community" />
                  <ShBadge kind="unverified" label="Unverified" />
                  <ShBadge kind="factory" label="Shelves Labs" />
                </div>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show where a package comes from",
          code: `import { ShBadge } from "@shelveslabs/ui";

<ShBadge kind="verified" label="Verified" />;`,
        },
        {
          title: "Name the format extension",
          code: `<ShBadge kind="extension" label="Format" title="Example Format" />;`,
        },
      ],
    },
    {
      name: "ShDot",
      entry: ".",
      summary:
        "A health dot with one shape per state: circle, diamond, square and ring. The state goes in `label` as text for assistive technology.",
      panels: [
        {
          surface: "inline",
          states: [
            {
              label: "Ok, warning, error, off and update ready",
              render: () => (
                <div className="gallery-line">
                  <ShDot state="ok" label="Active" />
                  <ShDot state="warning" label="Needs attention" />
                  <ShDot state="danger" label="Stopped" />
                  <ShDot state="off" label="Off" />
                  <ShDot state="update" label="Update ready" />
                </div>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Health of a service",
          code: `import { ShDot } from "@shelveslabs/ui";

<ShDot state="warning" label="Needs attention" />;`,
        },
      ],
    },
    {
      name: "ShEmptyState",
      entry: ".",
      summary: "An empty state: an icon, a title, one line on what to do and a button.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "With icon and action", render: empty },
            { label: "Focus on the action", focus: ".sh-btn", render: empty },
          ],
        },
      ],
      examples: [
        {
          title: "Say what to do when a list is empty",
          code: `import { ShEmptyState, ShIcon } from "@shelveslabs/ui";

<ShEmptyState
  icon={<ShIcon name="bell" />}
  title="No notifications"
  body="What plugins tell you shows up here."
  action={{ label: "Open settings", onActivate: openSettings }}
/>;`,
        },
      ],
    },
    {
      name: "ShOverlayCard",
      entry: ".",
      summary:
        "An inert card for the area beside the Quick Access menu: it never takes focus or input, and the pointer goes through it.",
      panels: [
        {
          surface: "inline",
          states: [
            {
              label: "Cards",
              render: () => (
                <div className="gallery-stack gallery-stack--narrow">
                  <ShOverlayCard title="Now playing">Low Orbit · 1 h 12 min</ShOverlayCard>
                  <ShOverlayCard title="Why">Picked up where you stopped yesterday.</ShOverlayCard>
                </div>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Inert card beside the panel",
          code: `import { ShOverlayCard } from "@shelveslabs/ui";

<ShOverlayCard title="Now playing">Low Orbit</ShOverlayCard>;`,
        },
      ],
    },
    {
      name: "ShLogLine",
      with: ["ShLogView"],
      entry: ".",
      summary:
        "A log line: the level in text, the source, the message in monospace and the time; A opens the detail of a line that has one. `ShLogView` adds the plugin chip, the level and source lists and a counter over the lines that pass the filter; new lines arrive through props.",
      panels: [
        {
          surface: "sidecar",
          states: [
            {
              label: "Levels",
              render: () => (
                <>
                  {logLine(0)}
                  {logLine(1)}
                  {logLine(2)}
                  {logLine(3)}
                </>
              ),
            },
            { label: "Focused", focus: ".sh-log__line", render: () => logLine(2) },
            { label: "Open", render: () => logLine(2, true) },
            { label: "View filtered by plugin", render: logView },
          ],
        },
      ],
      examples: [
        {
          title: "One log line",
          code: `import { ShLogLine } from "@shelveslabs/ui";

<ShLogLine
  level="warning"
  source="frontend"
  message="Slow frame: 48 ms"
  time="12:04:35"
/>;`,
        },
        {
          title: "Filterable log view",
          code: `import { ShLogView } from "@shelveslabs/ui";

<ShLogView
  entries={entries}
  levelOptions={[{ value: "all", label: "All levels" }]}
  level={level}
  onLevelChange={setLevel}
  sourceOptions={[{ value: "all", label: "All sources" }]}
  source={source}
  onSourceChange={setSource}
  levelMenuTitle="Level"
  sourceMenuTitle="Source"
  countText={(shown) => \`\${shown} lines\`}
/>;`,
        },
      ],
    },
    {
      name: "ShVerdict",
      entry: ".",
      client: "the client's compatibility badge and controller support icon",
      summary:
        "An icon in a tone with a short verdict and an optional detail: a rating, a compatibility level, the input an item accepts. The words say it all, so the tone is never the only signal. It is a focus stop only when it has an action.",
      panels: [
        {
          surface: "page",
          states: [
            {
              label: "Tones",
              render: () => (
                <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                  <ShVerdict
                    icon={<ShIcon name="eye" />}
                    label="Verified"
                    tone="ok"
                    detail="Plays well on this device"
                  />
                  <ShVerdict
                    icon={<ShIcon name="eye" />}
                    label="Playable"
                    tone="warning"
                    detail="Some text is small"
                  />
                  <ShVerdict icon={<ShIcon name="eye-off" />} label="Unsupported" tone="danger" />
                  <ShVerdict icon={<ShIcon name="sliders" />} label="Full controller support" />
                </div>
              ),
            },
            {
              label: "With action, focused",
              focus: ".sh-verdict",
              render: () => (
                <ShVerdict
                  icon={<ShIcon name="eye" />}
                  label="Verified"
                  tone="ok"
                  onActivate={noop}
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show a verdict with its detail",
          code: `import { ShIcon, ShVerdict } from "@shelveslabs/ui";

<ShVerdict
  icon={<ShIcon name="eye" />}
  label="Verified"
  tone="ok"
  detail="Plays well on this device"
/>;`,
        },
      ],
    },
    {
      name: "ShSkeleton",
      entry: ".",
      summary:
        "The place of loading content: text lines, a block at a ratio or a row with an icon, in the surface's light grey. It pulses by its own opacity, stops under reduced motion and stays out of assistive technology.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Lines", inset: true, render: () => <ShSkeleton lines={3} /> },
            {
              label: "Row with icon",
              inset: true,
              render: () => <ShSkeleton shape="row" />,
            },
            { label: "16:9 block", inset: true, render: () => <ShSkeleton shape="block" /> },
          ],
        },
      ],
      examples: [
        {
          title: "Placeholder while text loads",
          code: `import { ShSkeleton } from "@shelveslabs/ui";

<ShSkeleton lines={3} />;`,
        },
        { title: "Placeholder for a row with an icon", code: `<ShSkeleton shape="row" />;` },
      ],
    },
    {
      name: "ShErrorGuard",
      entry: ".",
      summary:
        "Draws its children and, when one of them fails to draw, a danger notice in its place with the title, the text and a try-again button. The failure stops there and the rest of the panel goes on.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "A part that failed",
              render: () => (
                <ShErrorGuard
                  title="The shelves did not draw"
                  body="The rest of the panel still works."
                  retryLabel="Try again"
                >
                  <Broken />
                </ShErrorGuard>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Keep a failing part from taking the panel down",
          code: `import { ShErrorGuard } from "@shelveslabs/ui";

<ShErrorGuard title="The list did not draw" body="The rest still works." retryLabel="Try again">
  <ShelfList />
</ShErrorGuard>;`,
        },
      ],
    },
  ],
};
