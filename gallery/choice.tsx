import { ShDropdownBox } from "@shelveslabs/ui";
import { ShColorChoice } from "@shelveslabs/ui";
import {
  ShActionMenu,
  ShChoiceDialog,
  ShChip,
  ShChoiceCards,
  ShChoiceList,
  ShCircleButton,
  ShDropdownChip,
  ShDropdownRow,
  ShIcon,
  ShReorderList,
  ShRow,
  ShSection,
  ShSegmented,
} from "@shelveslabs/ui";
import type { ShDropdownRowProps, ShMenuAction } from "@shelveslabs/ui";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

const COLORS = [
  { value: "#1a9fff", name: "Blue" },
  { value: "#59bf40", name: "Green" },
  { value: "#ffcf6b", name: "Yellow" },
  { value: "#e5534b", name: "Red" },
  { value: "#a66bff", name: "Violet" },
];

const sizes = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
];

const levels = [
  { value: "all", label: "Every level" },
  { value: "debug", label: "Debug" },
  { value: "info", label: "Info" },
  { value: "warning", label: "Warning" },
  { value: "error", label: "Error" },
];

const textSize = (extra: Partial<ShDropdownRowProps> = {}) => (
  <ShDropdownRow
    label="Text size"
    options={sizes}
    value="medium"
    onChange={noop}
    menuTitle="Text size"
    {...extra}
  />
);

const layoutActions: ShMenuAction[] = [
  { id: "rename", label: "Rename", onSelect: noop },
  { id: "duplicate", label: "Duplicate", onSelect: noop },
  { id: "default", label: "Set as default", onSelect: noop, disabled: true },
  { id: "delete", label: "Delete", onSelect: noop, tone: "danger" },
];

const layoutRow = () => (
  <ShRow
    label="Night layout"
    description="Level 2 · 6 items"
    onActivate={noop}
    after={<ShActionMenu label="Layout options" menuTitle="Night layout" actions={layoutActions} />}
  />
);

const nestedActions: ShMenuAction[] = [
  { id: "rename", label: "Rename", onSelect: noop },
  {
    id: "manage",
    label: "Manage",
    actions: [
      { id: "duplicate", label: "Duplicate", onSelect: noop },
      {
        id: "display",
        label: "Display",
        actions: [
          { id: "wide", label: "Wide cards", onSelect: noop },
          { id: "tall", label: "Tall cards", onSelect: noop },
        ],
      },
    ],
  },
];

const nestedRow = () => (
  <ShRow
    label="Night layout"
    onActivate={noop}
    after={<ShActionMenu label="Layout options" menuTitle="Night layout" actions={nestedActions} />}
  />
);

const snoozeActions: ShMenuAction[] = [
  { id: "day", label: "For a day", onSelect: noop },
  { id: "week", label: "For a week", onSelect: noop, initial: true },
  { id: "month", label: "For a month", onSelect: noop },
  { id: "never", label: "Never again", onSelect: noop },
];

const snoozeRow = () => (
  <ShRow
    label="Starfall Voyage"
    onActivate={noop}
    after={<ShActionMenu label="Hide for" menuTitle="Hide for" actions={snoozeActions} />}
  />
);

const longActions: ShMenuAction[] = [
  { id: "logs", label: "Logs of this plugin", onSelect: noop },
  { id: "copy", label: "Copy this layout to every level of the overlay", onSelect: noop },
];

const longActionRow = () => (
  <ShRow
    label="Night layout"
    onActivate={noop}
    after={<ShActionMenu label="Layout options" menuTitle="Night layout" actions={longActions} />}
  />
);

const cardLayout = (disabled = false) => (
  <ShSegmented
    ariaLabel="Card layout"
    options={[
      { value: "stack", label: "Stack" },
      { value: "list", label: "List" },
      { value: "grid", label: "Grid", disabled },
    ]}
    value="list"
    onChange={noop}
  />
);

const chips = (selected = false) => (
  <div className="sh-chips">
    <ShChip label="Standard" caret onActivate={noop} selected={selected} />
    <ShChip label="Profile · auto" onActivate={noop} />
    <ShChip label="Online · 2 h" onActivate={noop} />
  </div>
);

const shelves = [
  { id: "recent", name: "Recently played", games: "12 games" },
  { id: "favorites", name: "Favorites", games: "31 games" },
  { id: "installed", name: "Installed", games: "48 games" },
];

const longShelves = [
  { id: "backlog", name: "Games I bought on sale and never opened", games: "64 games" },
  shelves[0],
];

const shelfList = (items = shelves) => (
  <ShReorderList
    items={items}
    getId={(shelf) => shelf.id}
    renderLabel={(shelf) => shelf.name}
    rowParts={(shelf) => ({ description: shelf.games })}
    renderActions={() => (
      <ShCircleButton icon={<ShIcon name="eye" />} label="Show on Home" pressed onActivate={noop} />
    )}
    onReorder={noop}
    texts={{ grab: "Move", drop: "Drop", cancel: "Cancel", up: "Up", down: "Down" }}
    label="On Home"
  />
);

const toneActions: ShMenuAction[] = [
  { id: "play", label: "Play", onSelect: noop, tone: "ok", group: "play" },
  { id: "update", label: "Update", onSelect: noop, tone: "accent", group: "play" },
  { id: "properties", label: "Properties", onSelect: noop, group: "manage" },
  { id: "remove", label: "Remove", onSelect: noop, tone: "danger", group: "manage" },
];

const toneRow = () => (
  <ShRow
    label="Starfall Voyage"
    description="Installed"
    onActivate={noop}
    after={<ShActionMenu label="Game options" menuTitle="Starfall Voyage" actions={toneActions} />}
  />
);

const modes = (disabled = false) => (
  <ShChoiceCards
    ariaLabel="Update mode"
    value="ask"
    onChange={noop}
    cards={[
      { value: "auto", title: "Automatic", body: "Install updates in the background." },
      { value: "ask", title: "Ask first", body: "Show the notes and ask for a yes." },
      { value: "never", title: "Never", body: "Keep this version.", disabled },
    ]}
  />
);

const SORTS = [
  { value: "name", label: "Name" },
  { value: "played", label: "Last played" },
  { value: "size", label: "Size on disk" },
];

const box = () => (
  <ShDropdownBox menuTitle="Sort" options={SORTS} value="played" onChange={noop} width={200} />
);

export const choice: GalleryFamily = {
  id: "choice",
  title: "choice",
  summary:
    "Choosing among options. Dropdowns open the host's menu, or the library's own list when the host has none, drawn like the client's menu with 48 px items in both densities.",
  entries: [
    {
      name: "ShDropdownRow",
      with: ["useShChoice", "ShChoiceDialog"],
      client: "the client's dropdown row and its box",
      entry: ".",
      summary:
        "A row with the current value in the client's dropdown box: translucent white, rounded, with a down arrow. In the quick access panel the box sits under the label at the panel's width; on a page it sits at the end of the row. A opens the host's menu. Where the host has no menu, the options open in a dialog on its modal stack, `ShChoiceDialog`, under the menu title, with the current one marked and focused first; a pick or B closes it and gives focus back to the row. With neither, the library's list opens under the row. A label that does not fit wraps, above the box in the panel and beside it on a page. With `presentation` set to `auto`, two or three short options sit on the row as buttons, and a longer choice stays in the menu; `inline` asks for the buttons with up to four options.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Resting", render: () => textSize() },
            { label: "Focused", focus: ".sh-row", render: () => textSize() },
            {
              label: "With description",
              render: () => textSize({ description: "Applies to every shelf" }),
            },
            {
              label: "Open, without the host's menu",
              open: ".sh-row",
              focus: ".sh-choice:nth-child(3)",
              render: () => textSize(),
            },
            { label: "Disabled", render: () => textSize({ disabled: true }) },
            {
              label: "As a dialog, where the host has no menu",
              room: 280,
              render: () => (
                <ShChoiceDialog
                  options={sizes}
                  value="medium"
                  onChange={noop}
                  menuTitle="Text size"
                />
              ),
            },
            {
              label: "On its row",
              focus: ".sh-segmented__opt:nth-child(2)",
              render: () => textSize({ presentation: "auto" }),
            },
            {
              label: "Label that does not fit",
              render: () => textSize({ label: "Size of the text under the art of each game" }),
            },
          ],
        },
        {
          surface: "page",
          states: [
            { label: "On a page", render: () => textSize() },
            { label: "Focused", focus: ".sh-row", render: () => textSize() },
            {
              label: "Label that does not fit",
              render: () =>
                textSize({
                  label: "Size of the text under the art of each game on Home and in the Library",
                }),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Choose a value in a row",
          code: `import { ShDropdownRow } from "@shelveslabs/ui";

const sizes = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
];

<ShDropdownRow
  label="Text size"
  menuTitle="Text size"
  options={sizes}
  value={value}
  onChange={setValue}
/>;`,
        },
        {
          title: "A short choice on its row",
          code: `import { ShDropdownRow } from "@shelveslabs/ui";

<ShDropdownRow
  label="Card look"
  menuTitle="Card look"
  options={looks}
  value={look}
  onChange={setLook}
  presentation="auto"
/>`,
        },
        {
          title: "Show the options in a dialog of your own",
          code: `import { ShChoiceDialog, useShModal } from "@shelveslabs/ui";

const openModal = useShModal();

openModal(
  <ShChoiceDialog menuTitle="Text size" options={sizes} value={size} onChange={setSize} />,
);`,
        },
        {
          title: "Open the choice from your own trigger",
          code: `import { ShRow, useShChoice } from "@shelveslabs/ui";

const choice = useShChoice({ options: sizes, value, onChange: setValue, menuTitle: "Text size" });

return (
  <>
    <ShRow label="Text size" onActivate={choice.open} {...choice.triggerProps} />
    {choice.list}
  </>
);`,
        },
      ],
    },
    {
      name: "ShChoiceList",
      client: "the client's menu list and its radio rows",
      entry: ".",
      summary:
        "The library's own open list, for hosts without a menu: 48 px gray items on the client's menu panel, the current one lighter with a check and white text, the focused one white with dark text. B closes it.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Current and focused",
              focus: ".sh-choice:nth-child(4)",
              render: () => (
                <ShChoiceList options={levels} value="info" onChange={noop} menuTitle="Log level" />
              ),
            },
            {
              label: "Disabled option",
              render: () => (
                <ShChoiceList
                  options={sizes.map((o) => (o.value === "large" ? { ...o, disabled: true } : o))}
                  value="medium"
                  onChange={noop}
                  menuTitle="Text size"
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show a list in place",
          code: `import { ShChoiceList } from "@shelveslabs/ui";

<ShChoiceList
  menuTitle="Log level"
  options={levels}
  value={value}
  onChange={setValue}
  onClose={close}
/>;`,
        },
      ],
    },
    {
      name: "ShActionMenu",
      with: ["useShActionMenu"],
      client: "the client's context menu",
      entry: ".",
      summary:
        "An icon button that opens a list of actions through the host's menu, or through the library's own list, which takes focus when it opens and gives it back to the trigger when it closes. `useShActionMenu` gives the same to any trigger. In the library's list, `tone` marks the destructive action (`danger`), a green one (`ok`) or a highlighted one (`accent`), and `group` separates actions with a 2 px line. An action with `actions` opens a submenu beside it, and a submenu's actions may open their own, as deep as the list goes; right opens one, left and B close it. The focus starts on the action marked `initial`, in a menu or a submenu, else on the first; the client's menu does the same through the host's `initialItem` props. The list keeps its width: a long label stays on one line, cut with an ellipsis, also when focused.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "In a row", render: layoutRow },
            { label: "Trigger focused", focus: ".sh-circle-btn", render: layoutRow },
            {
              label: "Open, first item focused",
              open: ".sh-circle-btn",
              focus: ".sh-choice:first-child",
              room: 200,
              render: layoutRow,
            },
            { label: "Tones and groups", open: ".sh-circle-btn", room: 240, render: toneRow },
            { label: "Submenus", open: ".sh-circle-btn", room: 160, render: nestedRow },
            {
              label: "Starts on its initial action",
              open: ".sh-circle-btn",
              room: 200,
              render: snoozeRow,
            },
            {
              label: "Destructive action focused",
              open: ".sh-circle-btn",
              focus: '.sh-choice[data-sh-tone="danger"]',
              room: 200,
              render: layoutRow,
            },
            {
              label: "Label that does not fit, focused",
              open: ".sh-circle-btn",
              focus: ".sh-choice:last-child",
              room: 110,
              render: longActionRow,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Add an actions button to a row",
          code: `import { ShActionMenu, ShRow } from "@shelveslabs/ui";

const actions = [
  { id: "rename", label: "Rename", onSelect: rename },
  { id: "delete", label: "Delete", onSelect: remove, tone: "danger" },
];

<ShRow
  label="Night layout"
  after={<ShActionMenu label="Layout options" menuTitle="Night layout" actions={actions} />}
/>;`,
        },
        {
          title: "Open the menu from your own trigger",
          code: `import { ShFocusable, useShActionMenu } from "@shelveslabs/ui";

const menu = useShActionMenu({ menuTitle: "Layout options", actions });

return (
  <>
    <ShFocusable
      as="button"
      onActivate={menu.open}
      elementRef={menu.triggerRef}
      {...menu.triggerProps}
    >
      Layout
    </ShFocusable>
    {menu.list}
  </>
);`,
        },
      ],
    },
    {
      name: "ShSegmented",
      client: "the client's segmented group",
      entry: ".",
      summary:
        "One choice among 2 to 4 options in the client's segmented group, the chosen one in the highlight gradient. In a section header and in the library's own look the options sit on a track; in the client's look the header option is a pill, and the chosen one differs by background and text. With the host's focus target the D-pad moves and A chooses; without it the arrow keys choose, as in a radio group.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Resting", inset: true, render: () => cardLayout() },
            {
              label: "Focused",
              inset: true,
              focus: ".sh-segmented__opt:first-child",
              render: () => cardLayout(),
            },
            { label: "Disabled option", inset: true, render: () => cardLayout(true) },
            {
              label: "In a section header",
              render: () => (
                <ShSection title="Cards" headerControl={cardLayout()}>
                  <ShRow label="Show the reason" onActivate={noop} />
                </ShSection>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Choose a card layout",
          code: `import { ShSegmented } from "@shelveslabs/ui";

<ShSegmented
  ariaLabel="Card layout"
  options={[
    { value: "stack", label: "Stack" },
    { value: "list", label: "List" },
    { value: "grid", label: "Grid" },
  ]}
  value={value}
  onChange={setValue}
/>;`,
        },
        {
          title: "Put it in a section header",
          code: `import { ShSection, ShSegmented } from "@shelveslabs/ui";

<ShSection
  title="Cards"
  headerControl={
    <ShSegmented ariaLabel="Card layout" options={layouts} value={value} onChange={setValue} />
  }
>
  {rows}
</ShSection>;`,
        },
      ],
    },
    {
      name: "ShChip",
      with: ["ShDropdownChip"],
      entry: ".",
      summary:
        "A chip for a mode, profile, network or filter; selected, it takes the highlight tone with white text. A removable chip is removed by B, Escape, or A when it has no other action. `ShDropdownChip` opens the same choice as `ShDropdownRow`, in a list over what follows.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Resting", inset: true, render: () => chips() },
            { label: "Selected", inset: true, render: () => chips(true) },
            {
              label: "Focused",
              inset: true,
              focus: ".sh-chip:first-child",
              render: () => chips(),
            },
            {
              label: "Removable",
              inset: true,
              render: () => (
                <ShChip label="Lantern" selected onRemove={noop} removeLabel="Show every plugin" />
              ),
            },
            {
              label: "List open",
              inset: true,
              open: ".sh-chip",
              focus: ".sh-choice:nth-child(2)",
              room: 250,
              render: () => (
                <ShDropdownChip options={levels} value="all" onChange={noop} menuTitle="Level" />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show a set of filters",
          code: `import { ShChip } from "@shelveslabs/ui";

<div className="sh-chips">
  <ShChip label="Installed" selected={filter === "installed"} onActivate={() => setFilter("installed")} />
  <ShChip label="Favorites" selected={filter === "favorites"} onActivate={() => setFilter("favorites")} />
</div>;`,
        },
        {
          title: "Make a chip removable",
          code: `<ShChip label="Racing" selected onRemove={remove} removeLabel="Remove Racing" />;`,
        },
        {
          title: "Pick a value from a chip",
          code: `import { ShDropdownChip } from "@shelveslabs/ui";

<ShDropdownChip menuTitle="Level" options={levels} value={value} onChange={setValue} />;`,
        },
      ],
    },
    {
      name: "ShReorderList",
      entry: ".",
      summary:
        "A list the controller reorders one row at a time: the grab button (A, or Y or X when A has another action) lifts the row, the D-pad moves it, A drops it and saves once, and B puts it back. `pointer` adds hold and drag for touch and mouse, which hides the label of the lifted row. `useShPointerReorder` gives the same drag to your own container, as a column or as a row (`flow: 'horizontal'`). Rows are the library's own, with the name on one line, cut with an ellipsis when it does not fit.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Resting", render: () => shelfList() },
            {
              label: "Focused",
              focus: "li:nth-child(2) .sh-row__main",
              render: () => shelfList(),
            },
            {
              label: "Lifted by touch",
              focus: "li:nth-child(2) .sh-row__main",
              mark: ["li:nth-child(2)", "data-sh-lifted", "true"],
              render: () => shelfList(),
            },
            {
              label: "Name that does not fit, focused",
              focus: "li:first-child .sh-row__main",
              render: () => shelfList(longShelves),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Reorder rows with the controller",
          code: `import { ShReorderList } from "@shelveslabs/ui";

<ShReorderList
  items={shelves}
  getId={(shelf) => shelf.id}
  renderLabel={(shelf) => shelf.name}
  onReorder={save}
  texts={{ grab: "Move", drop: "Drop", cancel: "Cancel", up: "Up", down: "Down" }}
  label="Shelves"
  pointer
/>;`,
        },
        {
          title: "Drag the rows of your own container",
          code: `import { useShPointerReorder } from "@shelveslabs/ui";

const drag = useShPointerReorder({ ids, onReorder: save, flow: "horizontal" });

<div onPointerDown={drag.onPointerDown}>{tiles}</div>;`,
        },
      ],
    },
    {
      name: "ShChoiceCards",
      client: "the client's list of option cards",
      entry: ".",
      summary:
        "One choice among a few options that each need a sentence: a title, a body and a round marker. The chosen card has translucent white and a filled marker; focused, a card takes the item card's panel. For short options, use a dropdown or ShSegmented.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Resting", render: () => modes() },
            { label: "Focused", focus: ".sh-choice-card:first-child", render: () => modes() },
            { label: "Disabled option", render: () => modes(true) },
          ],
        },
      ],
      examples: [
        {
          title: "Choose an update mode",
          code: `import { ShChoiceCards } from "@shelveslabs/ui";

<ShChoiceCards
  ariaLabel="Update mode"
  value={value}
  onChange={setValue}
  cards={[
    { value: "auto", title: "Automatic", body: "Install updates in the background." },
    { value: "ask", title: "Ask first", body: "Show the notes before installing." },
  ]}
/>;`,
        },
      ],
    },
    {
      name: "ShColorChoice",
      entry: ".",
      summary:
        "Colors as round samples in one horizontal group, each named; the chosen one has the check. With `customLabel`, a last stop is a field for a hex color, accepted only when it reads as one.",
      panels: [
        {
          surface: "sidecar",
          states: [
            {
              label: "Resting",
              inset: true,
              render: () => (
                <ShColorChoice label="Accent" colors={COLORS} value="#1a9fff" onChange={noop} />
              ),
            },
            {
              label: "Color focused",
              inset: true,
              focus: ".sh-swatch:nth-child(3)",
              render: () => (
                <ShColorChoice label="Accent" colors={COLORS} value="#1a9fff" onChange={noop} />
              ),
            },
            {
              label: "With a custom color",
              inset: true,
              render: () => (
                <ShColorChoice
                  label="Accent"
                  colors={COLORS}
                  value="#c0ffee"
                  customLabel="Custom color"
                  onChange={noop}
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Choose an accent color",
          code: `import { ShColorChoice } from "@shelveslabs/ui";

const colors = [
  { value: "#1a9fff", name: "Blue" },
  { value: "#59bf40", name: "Green" },
];

<ShColorChoice label="Accent" colors={colors} value={value} onChange={setValue} />;`,
        },
        {
          title: "Allow a hex color of the user's own",
          code: `<ShColorChoice
  label="Accent"
  colors={colors}
  value={value}
  customLabel="Custom color"
  onChange={setValue}
/>;`,
        },
      ],
    },
    {
      name: "ShDropdownBox",
      client: "the dropdown box alone",
      entry: ".",
      summary:
        "The dropdown's value box alone, for a row that holds other controls beside it: values of any type, options with an icon, at the width given or the value's. Disabled, it does not open.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Resting", render: box },
            { label: "Focused", focus: ".sh-pill", render: box },
            { label: "Open", open: ".sh-pill", room: 150, render: box },
            {
              label: "Disabled",
              render: () => (
                <ShDropdownBox
                  menuTitle="Sort"
                  options={SORTS}
                  value="name"
                  onChange={noop}
                  width={200}
                  disabled
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Put a dropdown next to other controls",
          code: `import { ShDropdownBox } from "@shelveslabs/ui";

<ShDropdownBox
  menuTitle="Sort"
  options={sorts}
  value={value}
  onChange={setValue}
  width={200}
/>;`,
        },
      ],
    },
  ],
};
