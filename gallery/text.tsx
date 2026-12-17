import { ShBanner, ShMediaCard, ShRow, ShTextBlock, ShTextList } from "@shelveslabs/ui";
import { RichText, ShNotesBox, ShReleaseNotes, readNotes } from "@shelveslabs/ui/client";
import { ShScrollingText } from "@shelveslabs/ui/scrolling-text";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

const NOTES = `## Fixes

Shelves keep their **order** after an update, and *Surprise Me* skips hidden games.

- The Home row loads in one pass
- Logs show the plugin's version

\`\`\`
shps validate
\`\`\``;

const blocks = readNotes(NOTES).blocks;

const releaseNotes = () => (
  <ShReleaseNotes
    title="Lantern 4.0.1"
    date="Nov 18, 2026"
    notes={NOTES}
    address="https://example.org/deck-shelves/4.0.1"
    cutText="The rest is in the full notes."
  />
);

const notesBox = () => (
  <ShNotesBox
    title="Lantern 4.0.1"
    date="Nov 18, 2026"
    notes={NOTES}
    height={140}
    onActivate={noop}
  />
);

const reading = () => (
  <div>
    <ShTextBlock kind="heading">Smart shelves</ShTextBlock>
    <ShTextBlock>
      A smart shelf fills itself from the rules you give it, and keeps up as your library changes.
    </ShTextBlock>
    <ShTextList
      items={["Pick a source", "Add filters", "Choose an order"]}
      ariaLabel="How to start"
    />
    <ShBanner focusable title="Rules stay on this device">
      Nothing about your library leaves it.
    </ShBanner>
  </div>
);

const LONG_NAME = "Starfall Voyage: The Complete Edition with Every Expansion";

const longRow = () => (
  <ShRow
    label={<ShScrollingText>{LONG_NAME}</ShScrollingText>}
    description={
      <ShScrollingText>
        Installed on the microSD card, 41.2 GB, last played yesterday
      </ShScrollingText>
    }
    onActivate={noop}
  />
);

const longCard = () => (
  <ShMediaCard
    title={<ShScrollingText>{LONG_NAME}</ShScrollingText>}
    label={LONG_NAME}
    caption={<ShScrollingText>Played 12 hours this month</ShScrollingText>}
    size="wide"
    fill="linear-gradient(135deg, #2a475e, #1b2838)"
    width={260}
    onActivate={noop}
  />
);

export const text: GalleryFamily = {
  id: "text",
  title: "text",
  summary:
    "Rich text and release notes. The rest of the text uses the library's type and color tokens.",
  entries: [
    {
      name: "RichText",
      with: ["readNotes"],
      client: "The client's rich text",
      entry: "./client",
      summary:
        "Notes as formatted text: the client's rich text when the host supplies it, and the library's own otherwise, with headings, paragraphs, lists, emphasis and code blocks. A link shows as its text. `readNotes` reads the Markdown subset of the notes.",
      panels: [
        {
          surface: "sidecar",
          states: [{ label: "Blocks", inset: true, render: () => <RichText blocks={blocks} /> }],
        },
      ],
      examples: [
        {
          title: "Show notes",
          code: `import { RichText, readNotes } from "@shelveslabs/ui/client";

const { blocks } = readNotes(notes);

<RichText blocks={blocks} />;`,
        },
      ],
    },
    {
      name: "ShReleaseNotes",
      entry: "./client",
      summary:
        "A version's notes: title and date, the notes block by block, each block a focus stop so the D-pad can read long notes, the cut line and the address of the full notes as text, which never opens.",
      panels: [
        {
          surface: "sidecar",
          states: [
            { label: "Notes", render: releaseNotes },
            {
              label: "Focused on a block",
              focus: ".sh-release__stop:nth-of-type(2)",
              render: releaseNotes,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show a version's notes",
          code: `import { ShReleaseNotes } from "@shelveslabs/ui/client";

<ShReleaseNotes
  title="Version 4.0.1"
  date="Nov 18, 2026"
  notes={notes}
  address="https://example.org/releases/4.0.1"
  cutText="The rest is in the full notes."
/>;`,
        },
      ],
    },
    {
      name: "ShNotesBox",
      client: "The client's release notes box",
      entry: "./client",
      summary:
        "The release notes box of a page: title, date and the start of the notes, cut at the given height with a fade. Activating it opens the full notes, which is what the plugin does in `onActivate`.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Rest", render: notesBox },
            { label: "Focused", focus: ".sh-notes-box", render: notesBox },
          ],
        },
      ],
      examples: [
        {
          title: "Open the notes from a box",
          code: `import { ShNotesBox } from "@shelveslabs/ui/client";

<ShNotesBox title="Version 4.0.1" date="Nov 18, 2026" notes={notes} height={140} onActivate={openNotes} />;`,
        },
      ],
    },
    {
      name: "ShTextBlock",
      with: ["ShTextList", "ShBanner"],
      entry: ".",
      summary:
        "A piece of reading text (heading, subheading or paragraph) that is a focus stop with no action, so the D-pad can move through a page of text block by block. `ShTextList` does the same with items, and `ShBanner focusable` is the highlight that is also a stop.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Rest", render: reading },
            {
              label: "Focused on a paragraph",
              focus: ".sh-text-block:nth-child(2)",
              render: reading,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Read a page of text",
          code: `import { ShBanner, ShTextBlock, ShTextList } from "@shelveslabs/ui";

<>
  <ShTextBlock kind="heading">Smart shelves</ShTextBlock>
  <ShTextBlock>A smart shelf fills itself from the rules you give it.</ShTextBlock>
  <ShTextList items={["Pick a source", "Add filters"]} ariaLabel="Tips" />
  <ShBanner focusable title="Rules stay on this device">
    Nothing about your library leaves it.
  </ShBanner>
</>;`,
        },
      ],
    },
    {
      name: "ShScrollingText",
      entry: "./scrolling-text",
      summary:
        "A line cut with an ellipsis that, with focus on the stop or the line around it, shows the rest: after a moment at the start it moves at a constant speed to the end, holds there and goes back, for as long as focus stays. It moves only when the text does not fit, stops and returns to the start when focus leaves, and stays still with reduced motion. It fits wherever the library takes a text: a row's label and description, a result row's title, a media card's title and caption (which then needs `label`), the labels of a reorder list.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Rest", render: longRow },
            { label: "Focused", focus: ".sh-row", render: longRow },
          ],
        },
        {
          surface: "inline",
          states: [
            { label: "Card", render: longCard },
            { label: "Focused card", focus: ".sh-media-card", render: longCard },
          ],
        },
      ],
      examples: [
        {
          title: "Scroll a long row label",
          code: `import { ShRow } from "@shelveslabs/ui";
import { ShScrollingText } from "@shelveslabs/ui/scrolling-text";

<ShRow
  label={<ShScrollingText>{longName}</ShScrollingText>}
  description={<ShScrollingText>{details}</ShScrollingText>}
  onActivate={open}
/>;`,
        },
      ],
    },
  ],
};
