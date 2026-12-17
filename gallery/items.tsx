import { ShArtBox, ShIcon, ShLaunchButton, ShMediaCard, ShTag } from "@shelveslabs/ui";
import { ShDateMark, ShFeedItem, ShPrice, ShProgressRow, ShStatusBar } from "@shelveslabs/ui/items";
import { ShAvatar } from "@shelveslabs/ui/people";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

// Sample art drawn in place: a gradient in the item's hue.
const art = (hue: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="${hue}"/><stop offset="1" stop-color="#11161d"/></linearGradient></defs><rect width="16" height="9" fill="url(#g)"/></svg>`,
  )}`;

const statusBar = () => (
  <ShStatusBar
    main={<ShLaunchButton state="play" label="Play" onActivate={noop} />}
    facts={[
      { id: "last", label: "Last played", value: "Today" },
      { id: "time", label: "Play time", value: "38 h" },
      { id: "goals", label: "Achievements", value: "12 of 30" },
    ]}
    actions={[
      { id: "settings", icon: <ShIcon name="sliders" />, label: "Settings", onActivate: noop },
      { id: "more", icon: <ShIcon name="more" />, label: "More", onActivate: noop },
    ]}
  />
);

const progressRows = () => (
  <>
    <ShProgressRow
      art={<ShArtBox ratio="square" width={48} src={art("#a5643a")} label="Collector" />}
      title="Collector"
      description="Find every map piece"
      value={12}
      max={30}
      valueText="12 of 30"
      meta="Rare"
      onActivate={noop}
    />
    <ShProgressRow
      art={<ShArtBox ratio="square" width={48} src={art("#2e7d5b")} label="First flight" />}
      title="First flight"
      description="Finish the first level"
      done
      doneText="Unlocked 3 May"
    />
    <ShProgressRow
      title="Secret"
      description="Hidden until unlocked"
      art={<ShArtBox ratio="square" width={48} label="Secret" />}
      locked
      value={0}
    />
    <ShProgressRow
      art={<ShArtBox ratio="landscape" width={86} src={art("#3a6ea5")} label="Tidewater" />}
      title="Tidewater"
      value={1.2}
      max={4}
      valueText="1.2 GB of 4 GB"
      meta="38 MB/s"
    />
  </>
);

const feed = () => (
  <>
    <ShFeedItem
      avatar={<ShAvatar name="Ana Lima" presence="active" decorative />}
      headline="Ana Lima finished Tidewater"
      time="2 h ago"
      body="Her first finish, in 4 h 12 min."
      onActivate={noop}
    />
    <ShFeedItem
      avatar={<ShAvatar name="Bo Reyes" decorative />}
      headline="Bo Reyes shared a screenshot"
      time="Yesterday"
      media={<ShArtBox ratio="landscape" width={220} src={art("#7a4fa0")} label="Screenshot" />}
    />
  </>
);

const storeCards = () => (
  <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
    <ShMediaCard
      size="wide"
      title="Low Orbit"
      art={art("#3a6ea5")}
      caption={
        <ShPrice final="$12.00" original="$20.00" discount="-40%" originalLabel="Original price" />
      }
      onActivate={noop}
    />
    <ShMediaCard
      size="wide"
      title="Kettle Moss: Spring update"
      art={art("#2e7d5b")}
      tags={<ShTag label="Update" tone="info" />}
      description="New levels and a photo mode."
      caption="Today"
      onActivate={noop}
    />
    <ShMediaCard
      size="wide"
      title="Paper Harbor live race"
      art={art("#a5643a")}
      badges={<ShDateMark label="12 December" month="Dec" day="12" />}
      tags={<ShTag label="Event" tone="accent" />}
      caption="18:00 to 20:00"
      onActivate={noop}
    />
  </div>
);

export const items: GalleryFamily = {
  id: "items",
  title: "items",
  summary:
    "The items of a library, a store or a feed, from `@shelveslabs/ui/items`: the status bar of an item's page, rows that advance, the feed, the price and the date of an event. The data comes from the plugin.",
  entries: [
    {
      name: "ShStatusBar",
      entry: "./items",
      client: "The app's status bar",
      summary:
        "The strip of an item's page: the main button at the start, facts of label over value (not focus stops) and icon actions at the end. Under 600 of page width the facts move below the button.",
      panels: [{ surface: "screen", states: [{ label: "Rest", render: statusBar }] }],
      examples: [
        {
          title: "Show an item's status",
          code: `import { ShLaunchButton } from "@shelveslabs/ui";
import { ShStatusBar } from "@shelveslabs/ui/items";

<ShStatusBar
  main={<ShLaunchButton state="play" label="Play" onActivate={play} />}
  facts={[
    { id: "last", label: "Last played", value: "Today" },
    { id: "time", label: "Play time", value: "38 h" },
  ]}
/>;`,
        },
      ],
    },
    {
      name: "ShProgressRow",
      entry: "./items",
      client: "The client's achievement row and download row",
      summary:
        "A focus stop for an item that advances: art or icon, title, description, and a bar with the value text and a `meta` at the end. When done, the bar gives way to the done text; when locked, the art is dimmed.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "In progress, done, locked and downloading", render: progressRows },
            { label: "Focused", focus: ".sh-progress-row:first-child", render: progressRows },
          ],
        },
      ],
      examples: [
        {
          title: "Show an achievement",
          code: `import { ShProgressRow } from "@shelveslabs/ui/items";

<ShProgressRow
  title="Collector"
  description="Find every map piece"
  value={12}
  max={30}
  valueText="12 of 30"
  meta="Rare"
  onActivate={open}
/>;`,
        },
        {
          title: "Show a download",
          code: `import { ShProgressRow } from "@shelveslabs/ui/items";

<ShProgressRow title="Tidewater" value={1.2} max={4} valueText="1.2 GB of 4 GB" meta="38 MB/s" />;`,
        },
      ],
    },
    {
      name: "ShFeedItem",
      entry: "./items",
      client: "The client's activity feed item",
      summary:
        "A focus stop for an activity entry: avatar or icon, the plugin's headline, the time in gray and, optionally, a body text and media below.",
      panels: [{ surface: "page", states: [{ label: "Text and media", render: feed }] }],
      examples: [
        {
          title: "Show an activity entry",
          code: `import { ShFeedItem } from "@shelveslabs/ui/items";

<ShFeedItem
  headline="Ana Lima finished Tidewater"
  time="2 h ago"
  body="Her first finish, in 4 h 12 min."
  onActivate={open}
/>;`,
        },
      ],
    },
    {
      name: "ShPrice",
      with: ["ShDateMark"],
      parts: [{ name: "ShMediaCard", entry: "." }],
      entry: "./items",
      client: "The client's store card and price, and its news and event cards",
      summary:
        "The final price and, with a discount, the percentage block in the ok tone and the original price struck through, read as the original. A store card is a `ShMediaCard` with the price in its caption. A news card and an event card are the wide card with a tag for the kind, and the event card carries a `ShDateMark` (month over day, or the live text) in the corner of its art.",
      panels: [
        {
          surface: "wide",
          states: [{ label: "Store, news and event", render: storeCards }],
        },
      ],
      examples: [
        {
          title: "Show a discounted price",
          code: `import { ShMediaCard } from "@shelveslabs/ui";
import { ShPrice } from "@shelveslabs/ui/items";

<ShMediaCard
  size="wide"
  title="Low Orbit"
  art={art}
  caption={<ShPrice final="$12.00" original="$20.00" discount="-40%" originalLabel="Original price" />}
  onActivate={open}
/>;`,
        },
        {
          title: "Mark the date of an event",
          code: `import { ShMediaCard } from "@shelveslabs/ui";
import { ShDateMark } from "@shelveslabs/ui/items";

<ShMediaCard
  size="wide"
  title="Paper Harbor live race"
  art={art}
  badges={<ShDateMark label="12 December" month="Dec" day="12" />}
  caption="18:00 to 20:00"
  onActivate={open}
/>;`,
        },
      ],
    },
  ],
};
