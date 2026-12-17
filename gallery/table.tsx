import { useState } from "react";
import { ShPagination, ShTable } from "@shelveslabs/ui/table";
import type { GalleryFamily } from "./types";

const noop = () => undefined;

const COLUMNS = [
  { key: "game", label: "Game", width: "2fr" },
  { key: "sessions", label: "Sessions", align: "end" as const },
  { key: "hours", label: "Hours", align: "end" as const },
];
const ROWS = [
  { key: "starfall", cells: { game: "Starfall Voyage", sessions: "48", hours: "61.5" } },
  { key: "tidewater", cells: { game: "Tidewater", sessions: "22", hours: "18.0" } },
  { key: "orbit", cells: { game: "Low Orbit: The Long Way Round", sessions: "9", hours: "7.2" } },
];

const table = (onActivate?: (key: string) => void) => (
  <ShTable label="Play time by game" columns={COLUMNS} rows={ROWS} onActivate={onActivate} />
);

function Pages(p: { start?: number }) {
  const [page, setPage] = useState(p.start ?? 0);
  return (
    <ShPagination
      page={page}
      count={7}
      onPageChange={setPage}
      positionText={`Page ${page + 1} of 7`}
      previousLabel="Previous page"
      nextLabel="Next page"
    />
  );
}

export const tableFamily: GalleryFamily = {
  id: "table",
  title: "table",
  summary: "Data in columns and paging through a long list, from `@shelveslabs/ui/table`.",
  entries: [
    {
      name: "ShTable",
      entry: "./table",
      summary:
        "A table of a few columns: the header row in the description gray, then a focus stop per row, drawn like the library's rows, which the D-pad moves through. Each column takes the share of the width the plugin gives; numbers sit at the end, and a cell that does not fit wraps. Without `onActivate` the rows are read only; the plugin's `empty` text shows when there are no rows.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Read only", render: () => table() },
            {
              label: "Focused on a row",
              focus: ".sh-table__row:nth-child(3)",
              render: () => table(noop),
            },
            {
              label: "No rows",
              render: () => (
                <ShTable
                  label="Play time by game"
                  columns={COLUMNS}
                  rows={[]}
                  empty="Nothing played yet"
                />
              ),
            },
          ],
        },
        { surface: "qam", states: [{ label: "In the panel", render: () => table(noop) }] },
      ],
      examples: [
        {
          title: "Show play time by game",
          code: `import { ShTable } from "@shelveslabs/ui/table";

<ShTable
  label="Play time by game"
  columns={[
    { key: "game", label: "Game", width: "2fr" },
    { key: "hours", label: "Hours", align: "end" },
  ]}
  rows={[
    { key: "starfall", cells: { game: "Starfall", hours: "61.5" } },
    { key: "tidewater", cells: { game: "Tidewater", hours: "18.0" } },
  ]}
  onActivate={openGame}
  empty="Nothing played yet"
/>;`,
        },
      ],
    },
    {
      name: "ShPagination",
      entry: "./table",
      summary:
        "The previous and next buttons around a position text that the plugin writes and a screen reader hears on each change. L1 and R1 change the page from anywhere inside, with the buttons' footer texts. At an end the button fades and the bumper press carries on.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "First page", render: () => <Pages /> },
            {
              label: "Focused on next",
              focus: ".sh-circle-btn:last-of-type",
              render: () => <Pages start={3} />,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Page through a list",
          code: `import { useState } from "react";
import { ShPagination } from "@shelveslabs/ui/table";

function Pages() {
  const [page, setPage] = useState(0);
  return (
    <ShPagination
      page={page}
      count={7}
      onPageChange={setPage}
      positionText={\`Page \${page + 1} of 7\`}
      previousLabel="Previous page"
      nextLabel="Next page"
    />
  );
}`,
        },
      ],
    },
  ],
};
