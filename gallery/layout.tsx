import {
  ShBlock,
  ShBlockGrid,
  ShIcon,
  ShInfoCard,
  ShLetterRail,
  ShListWindow,
  ShRow,
  ShScrollArea,
  ShTickRow,
} from "@shelveslabs/ui";
import { ShCollapsible, ShColumns, ShPageShell, ShToggleRow, ShValueRow } from "@shelveslabs/ui";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

const blocks = () => (
  <ShBlockGrid>
    {(["third", "third", "third", "half", "half", "whole"] as const).map((span, at) => (
      <ShBlock key={at} span={span}>
        <div>{span}</div>
      </ShBlock>
    ))}
  </ShBlockGrid>
);

const rail = () => (
  <ShLetterRail
    label="Jump to letter"
    letters={"ABCDEFGHIJ".split("")}
    available={["A", "B", "D", "E", "H"]}
    current="D"
    onJump={noop}
  />
);

const columns = () => (
  <ShPageShell title="Settings" onBack={noop} backLabel="Back">
    <ShColumns
      left={
        <ShCollapsible title="Interface" variant="box">
          <ShValueRow label="Level" value="Standard" pill onActivate={noop} />
        </ShCollapsible>
      }
      right={
        <ShCollapsible title="Behavior" variant="box">
          <ShToggleRow label="Open on the last shelf" checked onChange={noop} />
        </ShCollapsible>
      }
    />
  </ShPageShell>
);

export const layout: GalleryFamily = {
  id: "layout",
  title: "layout",
  summary:
    "Layout pieces for a page: columns, a grid of blocks, an area that scrolls, a rail of letters and a list shown in windows. Scrolling is the CSS scrolling of the page body and the sidecar, with focus bringing the element away from the edges.",
  entries: [
    {
      name: "ShColumns",
      entry: ".",
      summary:
        "Two columns when the page body is 960 or wider; below that, the left one and then the right one, in focus order. The D-pad goes through a column top to bottom, and to the other one as it sits, beside or below. The width is the body's (`@container sh-page`), not the screen's.",
      panels: [
        { surface: "screen", states: [{ label: "Body under 960", render: columns }] },
        { surface: "wide", states: [{ label: "Body of 960 or more", render: columns }] },
      ],
      examples: [
        {
          title: "Lay out two columns",
          code: `import { ShCollapsible, ShColumns } from "@shelveslabs/ui";

<ShColumns
  left={<ShCollapsible title="Interface" variant="box">{interfaceRows}</ShCollapsible>}
  right={<ShCollapsible title="Behavior" variant="box">{behaviorRows}</ShCollapsible>}
/>;`,
        },
      ],
    },
    {
      name: "ShBlockGrid",
      with: ["ShBlock"],
      entry: ".",
      summary:
        "Blocks of a page in rows, each one a third, a half or the whole width; under 960 of body they all take the full width. It suits a grid of statistics charts. The D-pad moves between blocks as they sit, and top to bottom inside one.",
      panels: [
        { surface: "screen", states: [{ label: "Body under 960", render: blocks }] },
        { surface: "wide", states: [{ label: "Body of 960 or more", render: blocks }] },
      ],
      examples: [
        {
          title: "Arrange blocks in a grid",
          code: `import { ShBlock, ShBlockGrid } from "@shelveslabs/ui";

<ShBlockGrid>
  <ShBlock span="half">{playTime}</ShBlock>
  <ShBlock span="half">{sessions}</ShBlock>
  <ShBlock span="whole">{perGame}</ShBlock>
</ShBlockGrid>;`,
        },
      ],
    },
    {
      name: "ShInfoCard",
      entry: ".",
      summary:
        "A framed card of facts under a small dim title with an optional icon, as a diagnostics page shows the system's: rows, tiles, figures or lines go in it top to bottom.",
      panels: [
        {
          surface: "page",
          states: [
            {
              label: "Title and rows",
              render: () => (
                <ShInfoCard icon={<ShIcon name="sliders" />} title="Software">
                  <ShValueRow label="System" value="SteamOS 3.8" />
                  <ShValueRow label="Version" value="3.5.2" />
                </ShInfoCard>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Group the facts of one part",
          code: `import { ShIcon, ShInfoCard, ShValueRow } from "@shelveslabs/ui";

<ShInfoCard icon={<ShIcon name="sliders" />} title="Software">
  <ShValueRow label="System" value={system} />
</ShInfoCard>;`,
        },
      ],
    },
    {
      name: "ShScrollArea",
      entry: ".",
      summary:
        "Content up to the given height that scrolls by itself, such as a list of choices inside a form. It is never a focus stop, and focus entering it brings the stop into view.",
      panels: [
        {
          surface: "sidecar",
          states: [
            {
              label: "Height of 160",
              render: () => (
                <ShScrollArea maxHeight={160} label="Developers">
                  {["Ardent", "Bramble", "Cinder", "Driftwood", "Ember", "Fjord", "Gale"].map(
                    (name) => (
                      <ShTickRow
                        key={name}
                        label={name}
                        checked={name === "Cinder"}
                        onChange={noop}
                      />
                    ),
                  )}
                </ShScrollArea>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Scroll a list of choices",
          code: `import { ShScrollArea, ShTickRow } from "@shelveslabs/ui";

<ShScrollArea maxHeight={160} label="Developers">
  {names.map((name) => (
    <ShTickRow key={name} label={name} checked={picked.includes(name)} onChange={() => toggle(name)} />
  ))}
</ShScrollArea>;`,
        },
        {
          title: "Keep the focused row in view",
          code: `import { ShRow, ShScrollArea } from "@shelveslabs/ui";

<ShScrollArea maxHeight={240} followFocus label="Saves">
  {saves.map((save) => (
    <ShRow key={save.id} label={save.name} onActivate={() => open(save.id)} />
  ))}
</ShScrollArea>;`,
        },
      ],
    },
    {
      name: "ShLetterRail",
      entry: ".",
      client: "The client's quick-scroll letter",
      summary:
        "The letters of a long list in a vertical strip beside it. Each letter with items is a focus stop that jumps to them; letters without items are faint and skipped, and the current one is white.",
      panels: [
        {
          surface: "nav",
          states: [
            { label: "Rest", render: rail },
            {
              label: "Focused on a letter",
              focus: ".sh-letter-rail__letter:nth-child(4)",
              render: rail,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Jump through a long list",
          code: `import { ShLetterRail } from "@shelveslabs/ui";

<ShLetterRail
  label="Jump to letter"
  letters={letters}
  available={usedLetters}
  current={current}
  onJump={jumpTo}
/>;`,
        },
      ],
    },
    {
      name: "ShListWindow",
      entry: ".",
      summary:
        "The first items of a long list and a button that draws as many more, up to all of them.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "First three items",
              render: () => (
                <ShListWindow
                  items={[
                    "Starfall Voyage",
                    "Tidewater",
                    "Low Orbit",
                    "Kettle Moss",
                    "Paper Harbor",
                  ]}
                  size={3}
                  moreLabel="Show 3 more"
                  render={(name) => <ShRow key={name} label={name} />}
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show a list in windows",
          code: `import { ShListWindow, ShRow } from "@shelveslabs/ui";

<ShListWindow
  items={games}
  size={50}
  moreLabel="Show 50 more"
  render={(name) => <ShRow key={name} label={name} />}
/>;`,
        },
      ],
    },
  ],
};
