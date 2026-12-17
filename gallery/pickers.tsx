import { ShButton, ShButtonSet, ShModal, ShRow, ShSection } from "@shelveslabs/ui";
import {
  ShColorPicker,
  ShColorRow,
  ShDatePicker,
  ShDateRow,
  ShHelpTip,
  ShRangeRow,
  ShRating,
  ShTagPicker,
} from "@shelveslabs/ui/pickers";
import { ShFilePicker, useShFolderListing } from "@shelveslabs/ui/file-picker";
import type { ShFilePickerMode, ShFolder } from "@shelveslabs/ui/file-picker";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

const COLOR_TEXTS = {
  area: "Saturation and brightness",
  hue: "Hue",
  hex: "Hex",
  swatches: "Recent colors",
  reset: "Undo",
};
const ROW_TEXTS = { ...COLOR_TEXTS, done: "Done", cancel: "Cancel" };
const RECENT = [
  { value: "#1a9fff", name: "Blue" },
  { value: "#59bf40", name: "Green" },
  { value: "#ffcf6b", name: "Yellow" },
  { value: "#e5534b", name: "Red" },
  { value: "#a66bff", name: "Violet" },
];
const DATE_TEXTS = { previous: "Previous month", next: "Next month", choose: "Choose" };
const GENRES = [
  { value: "racing", label: "Racing" },
  { value: "puzzle", label: "Puzzle" },
  { value: "rpg", label: "RPG" },
  { value: "shooter", label: "Shooter" },
  { value: "strategy", label: "Strategy" },
];
const TAG_TEXTS = { add: "Add genre", remove: (label: string) => `Remove ${label}`, done: "Done" };

const picker = (original?: string) => (
  <ShColorPicker
    value="#3a7bd5"
    original={original}
    onChange={noop}
    texts={COLOR_TEXTS}
    swatches={RECENT}
  />
);

const colorDialog = () => (
  <ShModal
    title="Overlay color"
    size="narrow"
    actions={
      <ShButtonSet fill>
        <ShButton shape="wide" onActivate={noop}>
          Cancel
        </ShButton>
        <ShButton shape="wide" variant="primary" onActivate={noop}>
          Done
        </ShButton>
      </ShButtonSet>
    }
  >
    {picker("#e5534b")}
  </ShModal>
);

const colorRow = () => (
  <ShSection title="Overlay">
    <ShColorRow
      label="Text color"
      title="Text color"
      value="#ffcf6b"
      onChange={noop}
      texts={ROW_TEXTS}
      swatches={RECENT}
    />
  </ShSection>
);

const days = (extra: Partial<Parameters<typeof ShDatePicker>[0]> = {}) => (
  <ShDatePicker
    value="2026-11-18"
    today="2026-11-20"
    locale="en-US"
    onChange={noop}
    texts={DATE_TEXTS}
    {...extra}
  />
);

const dateRow = (value?: string) => (
  <ShSection title="Filter">
    <ShDateRow
      label="Played since"
      title="Played since"
      value={value}
      locale="en-US"
      today="2026-11-20"
      onChange={noop}
      onClear={noop}
      texts={{ ...DATE_TEXTS, none: "Any time", cancel: "Cancel", clear: "Clear" }}
    />
  </ShSection>
);

const range = (extra: Partial<Parameters<typeof ShRangeRow>[0]> = {}) => (
  <ShRangeRow
    label="Frame rate"
    description="Shelves show games in this range"
    value={[30, 90]}
    min={0}
    max={120}
    step={5}
    formatValue={(v) => `${v} fps`}
    switchLabel="Other end"
    onChange={noop}
    {...extra}
  />
);

const tags = (value: string[] = ["rpg", "racing"]) => (
  <ShTagPicker label="Genres" options={GENRES} value={value} onChange={noop} texts={TAG_TEXTS} />
);

const rating = () => (
  <ShRow
    label="Your rating"
    control={<ShRating label="Your rating" value={4} valueText="4 of 5" />}
  />
);

const helpRow = () => (
  <ShRow
    label="Sync every hour"
    after={
      <ShHelpTip label="About sync">
        Shelves and their order go to your other devices; art stays on this one.
      </ShHelpTip>
    }
  />
);

// Sample folders kept in memory: the picker reads no disk, and neither does the gallery.
const FOLDERS: Record<string, ShFolder> = {
  "/home/deck": {
    path: "/home/deck",
    parent: "",
    entries: [
      { name: "Backups", path: "/home/deck/Backups", folder: true },
      { name: "Screenshots", path: "/home/deck/Screenshots", folder: true },
      {
        name: "shelves.json",
        path: "/home/deck/shelves.json",
        folder: false,
        detail: "4 KB, today",
      },
      { name: "notes.txt", path: "/home/deck/notes.txt", folder: false, detail: "1 KB" },
    ],
  },
  "/home/deck/Backups": {
    path: "/home/deck/Backups",
    parent: "/home/deck",
    entries: [
      {
        name: "shelves-monday.json",
        path: "/home/deck/Backups/shelves-monday.json",
        folder: false,
      },
    ],
  },
  "/home/deck/Screenshots": { path: "/home/deck/Screenshots", parent: "/home/deck", entries: [] },
};
const readFolder = (path: string) => Promise.resolve(FOLDERS[path]);
const PLACES = [
  { path: "/home/deck", label: "Home" },
  { path: "/run/media/card", label: "microSD card" },
];
const FILE_TEXTS = {
  places: "Places",
  up: "Up",
  loading: "Reading the folder",
  empty: "Nothing here",
  failed: "This folder could not be read",
  choose: "Choose this folder",
  cancel: "Cancel",
};

// The first row takes the focus as a folder shows; inert, the state leaves the page's focus alone.
function FilePicker(p: { mode: ShFilePickerMode }) {
  const folder = useShFolderListing("/home/deck", readFolder);
  return (
    <div inert>
      <ShModal title={p.mode === "folder" ? "Backup folder" : "Import shelves"} size="narrow">
        <ShFilePicker
          mode={p.mode}
          accept={[".json"]}
          places={PLACES}
          {...folder}
          onChoose={noop}
          onCancel={noop}
          texts={FILE_TEXTS}
        />
      </ShModal>
    </div>
  );
}

export const pickers: GalleryFamily = {
  id: "pickers",
  title: "pickers",
  summary:
    "What a single row cannot choose, from `@shelveslabs/ui/pickers`: a color, a date, a range, several items as tags, a rating, and a help balloon for a setting. Every text comes from the plugin. The file picker has its own entry, `./file-picker`. The client has none of these pieces, so they follow the library's own look: focus by controller, both densities and both looks.",
  entries: [
    {
      name: "ShColorPicker",
      entry: "./pickers",
      summary:
        "Saturation and brightness in one area, hue on a bar, a preview with the hex value, and the plugin's own colors (given or recent; the piece stores nothing). The area and the bar are one focus stop each: the D-pad moves 5 % or 5 degrees by default, or the amount given and passes on at the edge, and touch and pointer drag. The field takes `#rgb` or `#rrggbb`, with or without `#`. With `original`, the preview shows both colors and X restores it.",
      panels: [
        {
          surface: "sidecar",
          states: [
            { label: "Inline", inset: true, render: () => picker() },
            {
              label: "Area focused",
              inset: true,
              focus: ".sh-color-area",
              render: () => picker(),
            },
            {
              label: "Hue focused, with the previous color",
              inset: true,
              focus: ".sh-hue",
              render: () => picker("#e5534b"),
            },
          ],
        },
        { surface: "modal", states: [{ label: "In a dialog", render: colorDialog }] },
      ],
      examples: [
        {
          title: "Pick a color",
          code: `import { ShColorPicker } from "@shelveslabs/ui/pickers";

<ShColorPicker
  value={value}
  onChange={setValue}
  original={saved}
  texts={{ area: "Saturation and brightness", hue: "Hue", hex: "Hex" }}
/>;`,
        },
      ],
    },
    {
      name: "ShColorRow",
      entry: "./pickers",
      summary:
        "A row with the color and its hex value at the end. Activating opens the picker in a dialog on the host's modal stack, with cancel and done (≡ is done); the color applies only on done. Without the stack, it opens under the row, takes focus and gives it back when it closes.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Resting", render: colorRow },
            { label: "Focused", focus: ".sh-row", render: colorRow },
            {
              label: "Open under the row, without the modal stack",
              open: ".sh-row",
              render: colorRow,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Pick a color from a row",
          code: `import { ShColorRow } from "@shelveslabs/ui/pickers";

<ShColorRow
  label="Text color"
  title="Text color"
  value={value}
  onChange={setValue}
  texts={{ area: "Saturation and brightness", hue: "Hue", hex: "Hex", done: "Done", cancel: "Cancel" }}
/>;`,
        },
      ],
    },
    {
      name: "ShDatePicker",
      entry: "./pickers",
      summary:
        "One month: a header with the previous and next month, the weekday names in the plugin's language starting on Monday by default, and the days. The days are one focus stop with a cursor: left and right move a day, across months; up and down move a week and pass on at the month's edge; L1 and R1 change the month; A chooses. Today has a ring, the chosen day the highlight, and the cursor the focus white, only while focus is on the days. Days outside `min` and `max` are dimmed and out of reach.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Resting", inset: true, render: () => days() },
            { label: "Days focused", inset: true, focus: ".sh-days", render: () => days() },
            {
              label: "With limits, from Sunday",
              inset: true,
              render: () => days({ min: "2026-11-05", max: "2026-11-26", firstDay: 0 }),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Pick a day",
          code: `import { ShDatePicker } from "@shelveslabs/ui/pickers";

<ShDatePicker
  value={value}
  onChange={setValue}
  locale="en-US"
  min="2026-11-05"
  max="2026-11-26"
  texts={{ previous: "Previous month", next: "Next month" }}
/>;`,
        },
      ],
    },
    {
      name: "ShDateRow",
      entry: "./pickers",
      summary:
        "A row with the date at the end, in the language's medium form, or the plugin's text when there is no date. It opens the picker like the color row, and choosing a day closes it. With `onClear`, X removes the date.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "With a date", render: () => dateRow("2026-11-02") },
            { label: "No date, focused", focus: ".sh-row", render: () => dateRow() },
            {
              label: "Open under the row",
              open: ".sh-row",
              render: () => dateRow("2026-11-02"),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Pick a date from a row",
          code: `import { ShDateRow } from "@shelveslabs/ui/pickers";

<ShDateRow
  label="Played since"
  title="Played since"
  value={value}
  onChange={setValue}
  onClear={() => setValue(undefined)}
  texts={{ previous: "Previous month", next: "Next month", none: "Any time", cancel: "Cancel" }}
/>;`,
        },
      ],
    },
    {
      name: "ShRangeRow",
      entry: "./pickers",
      summary:
        "A slider row with two ends on one track and the fill between them. It is one focus stop: left and right move the active end, A switches ends, an end stops at the other, and a press that does not move passes on. The pointer moves the nearest end.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Resting", render: () => range() },
            {
              label: "Focused, lower end active",
              focus: ".sh-row__main",
              render: () => range(),
            },
            { label: "Ends together", render: () => range({ value: [60, 60] }) },
          ],
        },
      ],
      examples: [
        {
          title: "Choose both ends of a range",
          code: `import { ShRangeRow } from "@shelveslabs/ui/pickers";

<ShRangeRow
  label="Frame rate"
  value={value}
  min={0}
  max={120}
  formatValue={(v) => \`\${v} fps\`}
  switchLabel="Other end"
  onChange={setValue}
/>;`,
        },
      ],
    },
    {
      name: "ShTagPicker",
      entry: "./pickers",
      summary:
        "The chosen items as removable chips (A, B or Escape) in a horizontal group, in the order they were added, and an add chip while options remain and there is room. Adding opens every option as a check row, in a dialog or under the tags; each check applies at once, and at `max` the options not chosen are disabled.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Resting", inset: true, render: () => tags() },
            {
              label: "Chip focused",
              inset: true,
              focus: ".sh-chip:first-child",
              render: () => tags(),
            },
            {
              label: "List open under the tags",
              inset: true,
              open: ".sh-tags__add",
              render: () => tags(),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Choose several genres",
          code: `import { ShTagPicker } from "@shelveslabs/ui/pickers";

<ShTagPicker
  label="Genres"
  options={genres}
  value={value}
  onChange={setValue}
  texts={{ add: "Add genre", remove: (label) => \`Remove \${label}\`, done: "Done" }}
/>;`,
        },
      ],
    },
    {
      name: "ShRating",
      entry: "./pickers",
      summary:
        "Marks filled up to the value, five by default, as one focus stop read as a slider: left and right change it by one and pass on at the ends, and the pointer sets the mark pressed. Without `onChange`, it is an image named by the value text.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Inline, editable",
              inset: true,
              render: () => (
                <ShRating label="Your rating" value={3} valueText="3 of 5" onChange={noop} />
              ),
            },
            {
              label: "Focused",
              inset: true,
              focus: ".sh-rating",
              render: () => (
                <ShRating label="Your rating" value={3} valueText="3 of 5" onChange={noop} />
              ),
            },
            { label: "Read-only, in a row", render: rating },
          ],
        },
      ],
      examples: [
        {
          title: "Let the user rate",
          code: `import { ShRating } from "@shelveslabs/ui/pickers";

<ShRating label="Your rating" value={value} valueText={\`\${value} of 5\`} onChange={setValue} />;`,
        },
        {
          title: "Show a rating without changing it",
          code: `<ShRating label="Your rating" value={4} valueText="4 of 5" />;`,
        },
      ],
    },
    {
      name: "ShFilePicker",
      with: ["useShFolderListing"],
      entry: "./file-picker",
      summary:
        "A file picker drawn from what the plugin reads: the places on top, the folder shown, an entry that goes up, and the folder's contents, each row a focus stop. To open a file, it lists only the files `accept` allows and picks one on its row; for a folder, it lists no files and picks the folder shown with the button. `useShFolderListing` keeps the folder shown and reads each folder opened through the plugin's function; here that is a set of sample folders in memory. While reading, on failure and for an empty folder, it says so in one line.",
      panels: [
        {
          surface: "modal",
          states: [
            { label: "File", render: () => <FilePicker mode="open" /> },
            {
              label: "File, entry focused",
              focus: ".sh-file-picker__list .sh-row:nth-child(2)",
              render: () => <FilePicker mode="open" />,
            },
            { label: "Folder", render: () => <FilePicker mode="folder" /> },
          ],
        },
      ],
      examples: [
        {
          title: "Choose a file to open",
          code: `import { ShFilePicker, useShFolderListing } from "@shelveslabs/ui/file-picker";

const folder = useShFolderListing("/home/user", readFolder);

<ShFilePicker
  mode="open"
  accept={[".json"]}
  {...folder}
  onChoose={open}
  onCancel={close}
  texts={texts}
/>;`,
        },
      ],
    },
    {
      name: "ShHelpTip",
      entry: "./pickers",
      summary:
        "A round question-mark button for the targets at the end of a row. Activating it opens the plugin's text in a balloon pointing at the button, and activating it again closes it; B closes it too. The balloon is not a focus stop: it describes the button while it is open.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Closed", render: helpRow },
            { label: "Focused", focus: ".sh-help__button", render: helpRow },
            { label: "Open", open: ".sh-help__button", room: 96, render: helpRow },
          ],
        },
      ],
      examples: [
        {
          title: "Explain a setting",
          code: `import { ShHelpTip } from "@shelveslabs/ui/pickers";
import { ShRow } from "@shelveslabs/ui";

<ShRow
  label="Sync every hour"
  after={<ShHelpTip label="About sync">Shelves and their order go to your other devices.</ShHelpTip>}
/>;`,
        },
      ],
    },
  ],
};
