import {
  ShActionGroup,
  ShArtBox,
  ShBadge,
  ShButton,
  ShCapabilityList,
  ShChip,
  ShCircleButton,
  ShCollapsible,
  ShEntryList,
  ShGroupTile,
  ShHero,
  ShIcon,
  ShIdentity,
  ShItemCard,
  ShKeptSection,
  ShKeyValue,
  ShNavList,
  ShNavRow,
  ShPageShell,
  ShPanelTitle,
  ShPillTabs,
  ShEntryRow,
  ShQamHeader,
  ShRow,
  ShSection,
  ShSegmented,
  ShShelf,
  ShSidecarPanel,
  ShSidecarTabs,
  ShStatusLine,
  ShSteps,
  ShTag,
  ShTile,
  ShTileGrid,
  ShToggleRow,
  createShSectionMemory,
} from "@shelveslabs/ui";
import type { ShHeaderAction, ShNavItem, ShState } from "@shelveslabs/ui";
import { ShOverlaySearch, ShSideNav } from "@shelveslabs/ui/overlays";
import type { ReactNode } from "react";
import { column, crewAndChat } from "./conversations";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

const behavior = () => (
  <ShSection title="Behavior">
    <ShToggleRow label="Enable shelves on Home" checked onChange={noop} />
    <ShNavRow label="Sources" meta="2 on" onActivate={noop} />
  </ShSection>
);

const places = [
  { id: "general", label: "General", icon: <ShIcon name="sliders" /> },
  { id: "shelves", label: "Shelves", icon: <ShIcon name="logs" />, meta: "7" },
  { id: "updates", label: "Updates", icon: <ShIcon name="download" /> },
  { id: "notes", label: "Release notes", icon: <ShIcon name="notes" /> },
];

const navList = () => (
  <ShNavList items={places} selected="general" onSelect={noop} ariaLabel="Settings" />
);

const settingsTabs = (icons = false) => (
  <ShPillTabs
    tabs={[
      { id: "general", label: "General", icon: icons ? <ShIcon name="sliders" /> : undefined },
      { id: "shelves", label: "Shelves", icon: icons ? <ShIcon name="logs" /> : undefined },
      { id: "backup", label: "Backup", icon: icons ? <ShIcon name="download" /> : undefined },
    ]}
    active="general"
    onChange={noop}
    ariaLabel="Settings"
  />
);

const pageShell = () => (
  <ShPageShell
    title="Weather Station"
    onBack={noop}
    backLabel="Back"
    headerExtra={<ShChip label="Standard" caret onActivate={noop} />}
    actions={[
      { id: "notes", icon: <ShIcon name="notes" />, label: "Help", onActivate: noop },
      { id: "logs", icon: <ShIcon name="logs" />, label: "Logs", onActivate: noop },
    ]}
    tabs={settingsTabs()}
  >
    {behavior()}
  </ShPageShell>
);

const flowPage = () => (
  <ShPageShell
    title="Import a file"
    onBack={noop}
    backLabel="Back"
    centered
    headerExtra={
      <ShSteps
        label="Progress"
        whole
        current={1}
        steps={[
          { id: "choose", label: "Choose the file" },
          { id: "review", label: "Review" },
          { id: "done", label: "Done" },
        ]}
      />
    }
  >
    {behavior()}
  </ShPageShell>
);

const updates = (open: boolean, extra = false) => (
  <ShCollapsible
    title="Updates"
    icon={<ShIcon name="download" />}
    count={2}
    countLabel="2 updates"
    defaultOpen={open}
    extra={extra ? <ShTag label="Advanced" tone="warning" /> : undefined}
  >
    <ShToggleRow label="Plugins from Shelves Labs" checked onChange={noop} />
    <ShToggleRow label="Only when no game is open" checked={false} onChange={noop} />
  </ShCollapsible>
);

// A memory that already holds the user's choice for one section.
const kept = createShSectionMemory();
kept.keep("tools", true);

const keptSections = () => (
  <>
    <ShKeptSection
      id="tools"
      memory={kept}
      title="Tools"
      icon={<ShIcon name="sliders" />}
      defaultOpen={false}
    >
      <ShToggleRow label="Show the column" checked onChange={noop} />
    </ShKeptSection>
    <ShKeptSection
      id="logs"
      memory={kept}
      title="Logs"
      icon={<ShIcon name="logs" />}
      defaultOpen={false}
    >
      <ShToggleRow label="Keep a week" checked onChange={noop} />
    </ShKeptSection>
  </>
);

const tools: ShHeaderAction[] = [
  { id: "add", icon: <ShIcon name="plus" />, label: "Add shelf", onActivate: noop },
  { id: "import", icon: <ShIcon name="download" />, label: "Import shelves", onActivate: noop },
  { id: "export", icon: <ShIcon name="copy" />, label: "Export shelves", onActivate: noop },
  { id: "more", icon: <ShIcon name="more" />, label: "More imports", onActivate: noop },
  { id: "reset", icon: <ShIcon name="refresh" />, label: "Reset shelves", onActivate: noop },
];

const rowActions: ShHeaderAction[] = [
  { id: "restore", icon: <ShIcon name="refresh" />, label: "Restore", onActivate: noop },
  { id: "remove", icon: <ShIcon name="trash" />, label: "Remove", onActivate: noop },
];

const sideItems: ShNavItem[] = [
  { id: "edit", label: "Edit shelves", icon: <ShIcon name="sliders" />, group: "lead" },
  { id: "recent", label: "Recently played", group: "rows" },
  { id: "favourites", label: "Favourites", group: "rows" },
  { id: "unplayed", label: "Never played", group: "rows" },
  { id: "notes", label: "Notes", icon: <ShIcon name="notes" />, group: "plugins" },
];

// The overlays draw over a whole screen; here they stay inside their sample and take no focus.
const stage = (content: ReactNode) => (
  <div className="gallery-overlay-stage" inert>
    {content}
  </div>
);

const sideNav = () =>
  stage(
    <ShSideNav
      label="Shelves"
      items={sideItems}
      headings={{ plugins: "Plugins" }}
      current="favourites"
      onPick={noop}
      onClose={noop}
    />,
  );

const overlaySearch = () =>
  stage(
    <ShOverlaySearch
      label="Search"
      value="star"
      onChange={noop}
      results={[
        { id: "1", label: "Starlit Harbor" },
        { id: "2", label: "Starlit Harbor II", detail: "Installed · 12 h played" },
        { id: "3", label: "Star Ferry" },
      ]}
      resultsLabel="Results"
      onClose={noop}
    />,
  );

const header = () => (
  <ShQamHeader
    title="Plugins"
    actions={[
      { id: "logs", icon: <ShIcon name="logs" />, label: "Logs", onActivate: noop },
      {
        id: "bell",
        icon: <ShIcon name="bell" />,
        label: "Notifications",
        count: 2,
        onActivate: noop,
      },
      { id: "settings", icon: <ShIcon name="sliders" />, label: "Settings", onActivate: noop },
    ]}
  />
);

const shelfCard = (extra: { selected?: boolean; dim?: boolean } = {}) => (
  <ShItemCard
    title="Recently played"
    tag={<ShTag label="Library" tone="accent" />}
    subtitle="12 games · on Home"
    meta="cached 2 h ago"
    onActivate={noop}
    actions={
      <>
        <ShCircleButton
          icon={<ShIcon name="eye" />}
          label="Show on Home"
          pressed
          onActivate={noop}
        />
        <ShCircleButton
          icon={<ShIcon name="trash" />}
          label="Delete"
          tone="danger"
          onActivate={noop}
        />
      </>
    }
    {...extra}
  />
);

const sourceTiles = () => (
  <ShTileGrid minWidth={160} label="Source">
    <ShTile
      title="Library"
      description="A section of your library"
      art="linear-gradient(135deg, #1c3b6b, #12233f)"
      icon={<ShIcon name="logs" />}
      selected
      onActivate={noop}
    />
    <ShTile
      title="Collection"
      description="One of your collections"
      art="linear-gradient(135deg, #3a2a6e, #151b29)"
      icon={<ShIcon name="link" />}
      onActivate={noop}
    />
    <ShTile
      title="Store"
      tag={<ShTag label="Online" tone="info" />}
      description="Needs the network"
      art="linear-gradient(135deg, #22433a, #111c1a)"
      icon={<ShIcon name="download" />}
      disabled
      onActivate={noop}
    />
  </ShTileGrid>
);

const filledTiles = () => (
  <ShTileGrid minWidth={160} label="Kind" fill>
    <ShTile title="Shelf" description="A row on the Home" onActivate={noop} />
    <ShTile title="Side menu" description="Beside the Home" onActivate={noop} />
  </ShTileGrid>
);

const iconTiles = () => (
  <ShTileGrid minWidth={160} label="Template">
    <ShTile
      title="Minimal"
      description="Frame time only"
      icon={<ShIcon name="sliders" />}
      iconBg="#2f6fd6"
      onActivate={noop}
    />
    <ShTile
      title="Battery"
      description="Power and time left"
      icon={<ShIcon name="bell" />}
      iconBg="#2a9d8f"
      selected
      onActivate={noop}
    />
  </ShTileGrid>
);

const sidecarTabs = () => (
  <ShSidecarTabs
    onBack={noop}
    backLabel="Close"
    tabs={[
      { id: "plugin", label: "Weather Station" },
      { id: "notifications", label: "Notifications", count: 2 },
      { id: "status", label: "Status" },
      { id: "logs", label: "Logs" },
    ]}
    active="plugin"
    onChange={noop}
    actions={[
      { id: "refresh", icon: <ShIcon name="refresh" />, label: "Refresh", onActivate: noop },
    ]}
    ariaLabel="Side panel"
  />
);

const plugin = (
  state: ShState,
  name: string,
  subtitle: string,
  bg: string,
  extra: { selected?: boolean } = {},
) => (
  <ShEntryRow
    icon={<ShIcon name="sliders" />}
    iconBg={bg}
    name={name}
    subtitle={subtitle}
    mark={state === "ok" ? undefined : { state, label: subtitle }}
    toggle={{ on: state !== "off", label: "Show tab in the Quick Access menu" }}
    onToggle={noop}
    onOpen={noop}
    {...extra}
  />
);

const pluginStates = () => (
  <>
    {plugin("ok", "Weather Station", "1.2.0", "#2f6fd6")}
    {plugin("warning", "Lantern", "Update ready", "#7a4fd1")}
    {plugin("danger", "Compass", "Backend stopped", "#2a9d8f")}
    {plugin("off", "Harbor Notes", "Off", "#c2603a")}
  </>
);

const pluginList = () => (
  <ShEntryList
    entries={[
      {
        id: "weather",
        icon: <ShIcon name="sliders" />,
        iconBg: "#2f6fd6",
        name: "Weather Station",
        subtitle: "1.2.0",
        toggle: { on: true, label: "Show tab" },
      },
      {
        id: "compass",
        icon: <ShIcon name="bell" />,
        iconBg: "#2a9d8f",
        name: "Compass",
        subtitle: "Backend stopped",
        mark: { state: "danger", label: "Backend stopped" },
        retry: "Try again",
        toggle: { on: false, label: "Show tab" },
      },
    ]}
    texts={{
      grab: "Move",
      drop: "Drop",
      cancel: "Cancel",
      up: "Up",
      down: "Down",
      open: "Open",
      menu: "Options",
    }}
    onOpen={noop}
    onToggle={noop}
    onRetry={noop}
    onReorder={noop}
    label="Plugins"
  />
);

const hero = () => (
  <ShHero
    title="Clock Overlay"
    icon={<ShIcon name="bell" />}
    iconBg="#7a4fd1"
    meta="Example Studio · Shelves Labs · MIT"
    tags={
      <>
        <ShBadge kind="native" label="Native" />
        <ShBadge kind="verified" label="Verified" />
      </>
    }
    aside={
      <>
        <span>1.4.0</span>
        <ShButton variant="primary" onActivate={noop}>
          Install
        </ShButton>
      </>
    }
  />
);

const capabilities = () => (
  <ShCapabilityList
    ariaLabel="What it can do"
    items={[
      { id: "ui.overlay", label: "Draw over games" },
      { id: "device.battery", label: "Read the battery level" },
      { id: "network", label: "Reach the network", note: "Only the addresses it declares" },
    ]}
    footer="Shelves Labs does not review plugins."
  />
);

const groupTiles = () => (
  <ShTileGrid minWidth={150} label="Collections">
    <ShGroupTile name="Weekend games" count="12 games" onActivate={noop} />
    <ShGroupTile name="Co-op" count="5 games" color="#3a5a40" onActivate={noop} />
    <ShGroupTile name="Backlog with a very long name that has to wrap" count="48 games" />
  </ShTileGrid>
);

const sectionVariants = () => (
  <>
    <ShSection title="Display" variant="page">
      <ShRow label="Brightness" onActivate={noop} />
    </ShSection>
    <ShSection title="Library" variant="list" count={3}>
      <ShRow label="Recently played" onActivate={noop} />
    </ShSection>
    <ShSection title="About this plugin" variant="detail" loading loadingLabel="Loading">
      <ShRow label="Version" description="1.2.0" onActivate={noop} />
    </ShSection>
  </>
);

const shelf = () => (
  <ShShelf label="Recently played" backdrop="linear-gradient(135deg, #1c3b6b, #12233f)">
    <ShArtBox
      ratio="portrait"
      width={120}
      title="Starfall Voyage"
      onActivate={noop}
      label="Starfall Voyage"
    />
    <ShArtBox
      ratio="portrait"
      width={120}
      title="Mossy Depths"
      onActivate={noop}
      label="Mossy Depths"
    />
    <ShArtBox
      ratio="portrait"
      width={120}
      title="Paper Harbor"
      onActivate={noop}
      label="Paper Harbor"
    />
    <ShGroupTile name="Co-op" count="5 games" onActivate={noop} />
  </ShShelf>
);

const rowTiles = () => (
  <ShTileGrid minWidth={320} label="Card layout">
    <ShTile
      layout="row"
      title="Compact"
      description="Title and one line"
      art="linear-gradient(135deg, #1c3b6b, #12233f)"
      icon={<ShIcon name="logs" />}
      selected
      onActivate={noop}
    />
    <ShTile
      layout="row"
      title="Detailed"
      description="Adds the play time and the last session"
      art="linear-gradient(135deg, #3a2a6e, #151b29)"
      icon={<ShIcon name="link" />}
      onActivate={noop}
    />
  </ShTileGrid>
);

const groupedNav = () => (
  <ShNavList
    items={[
      { id: "general", label: "General", icon: <ShIcon name="sliders" /> },
      { id: "sources", label: "Sources", icon: <ShIcon name="link" />, meta: "2" },
      { id: "backup", label: "Backup", group: "data", icon: <ShIcon name="download" /> },
      { id: "logs", label: "Logs", group: "data", icon: <ShIcon name="logs" />, disabled: true },
    ]}
    selected="general"
    onSelect={noop}
    ariaLabel="Settings"
  />
);

const countTabs = () => (
  <ShPillTabs
    tabs={[
      { id: "all", label: "All", count: 24 },
      { id: "installed", label: "Installed", count: 6 },
      { id: "updates", label: "Updates", count: 2 },
    ]}
    active="installed"
    onChange={noop}
    ariaLabel="Catalog"
    bumperMarks
  />
);

export const page: GalleryFamily = {
  id: "page",
  title: "page",
  summary:
    "What lays out a panel, a sidecar or a page: sections, navigation, tabs, the page frame, cards and tiles.",
  entries: [
    {
      name: "ShSection",
      client: "the client's panel section and its description text",
      entry: ".",
      parts: [{ name: "ControlGroup", entry: "./client" }],
      summary:
        "A titled group in the style of the client's panel group title (small, bold, uppercase, grey), with an optional count, a control at the end of the header and a note under the rows. `variant` is `panel`, `page`, `list`, `detail` or `tab`, the small title of a section inside one of the client's own tabs, which takes a quiet `meta` text beside it; `loading` shows a spinner. `ControlGroup` is the same group for a plugin that should take the client's own when the host lends it.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Title and rows", render: behavior },
            {
              label: "Count and note",
              render: () => (
                <ShSection
                  title="On Home"
                  count={3}
                  countLabel="3 shelves"
                  note="Button combos are changed in Controls."
                >
                  <ShRow label="Recently played" onActivate={noop} />
                </ShSection>
              ),
            },
            {
              label: "Inside a tab of the client's",
              render: () => (
                <ShSection title="Playing now" variant="tab" meta="3 of 12">
                  <ShRow label="Recently played" onActivate={noop} />
                </ShSection>
              ),
            },
            {
              label: "Control in the header",
              render: () => (
                <ShSection
                  title="Cards"
                  headerControl={
                    <ShSegmented
                      ariaLabel="Card layout"
                      options={[
                        { value: "stack", label: "Stack" },
                        { value: "grid", label: "Grid" },
                      ]}
                      value="stack"
                      onChange={noop}
                    />
                  }
                >
                  <ShRow label="Show the reason" onActivate={noop} />
                </ShSection>
              ),
            },
          ],
        },
        {
          surface: "page",
          states: [{ label: "Variants `page`, `list` and `detail`", render: sectionVariants }],
        },
      ],
      examples: [
        {
          title: "Group rows under a title",
          code: `import { ShRow, ShSection } from "@shelveslabs/ui";

<ShSection title="On Home" count={3} note="Button combos are changed in Controls.">
  <ShRow label="Recently played" onActivate={open} />
</ShSection>;`,
        },
        {
          title: "Take the client's group when it is lent",
          code: `import { ControlGroup } from "@shelveslabs/ui/client";

<ControlGroup title="Display">{rows}</ControlGroup>;`,
        },
      ],
    },
    {
      name: "ShNavList",
      client: "the client's Settings navigation",
      entry: ".",
      summary:
        "A column of places like the client's Settings navigation: items in grey, the selected one white and a tenth larger over an accent that fades to the right, the focused one with a stronger accent and the accent's border on the left. Items can be grouped, carry a count and be disabled. On a page the column takes the colour of the client's navigation.",
      panels: [
        {
          surface: "nav",
          states: [
            { label: "Selected", render: navList },
            { label: "Selected and focused", focus: ".sh-nav-item:nth-child(3)", render: navList },
            { label: "Groups, count and disabled item", render: groupedNav },
          ],
        },
      ],
      examples: [
        {
          title: "Navigate between places",
          code: `import { ShNavList } from "@shelveslabs/ui";

<ShNavList
  items={[
    { id: "general", label: "General" },
    { id: "backup", label: "Backup", meta: "2" },
  ]}
  selected={place}
  onSelect={setPlace}
  ariaLabel="Settings"
/>;`,
        },
      ],
    },
    {
      name: "ShPillTabs",
      client: "the client's page tab strip",
      entry: ".",
      summary:
        "The page's centred tab strip, each tab in uppercase: a pill in the client's look and a small corner in the library's own, with an optional icon and count. The selected tab is 15 % white and the focused one white. A theme changes the shape through `--sh-tab-radius`. Inside a page shell or a sidecar, L1 and R1 switch the tab from wherever the focus is, and `bumperMarks` draws the L1 and R1 marks.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Selected", inset: true, render: () => settingsTabs() },
            {
              label: "Focused",
              inset: true,
              focus: ".sh-pill-tab:nth-child(2)",
              render: () => settingsTabs(),
            },
            { label: "With icons", inset: true, render: () => settingsTabs(true) },
            { label: "With counts and L1 and R1 marks", inset: true, render: countTabs },
          ],
        },
      ],
      examples: [
        {
          title: "Switch the tab of a page",
          code: `import { ShPillTabs } from "@shelveslabs/ui";

<ShPillTabs
  tabs={[
    { id: "all", label: "All", count: 24 },
    { id: "installed", label: "Installed", count: 6 },
  ]}
  active={tab}
  onChange={setTab}
  ariaLabel="Catalog"
  bumperMarks
/>;`,
        },
      ],
    },
    {
      name: "ShPageShell",
      client: "the client's page frame and title",
      entry: ".",
      summary:
        "The full page: back, the title, extra content (a chip, Save and Discard), round buttons, an optional fixed strip and the tabs over the body. The body is the `sh-page` size container with 40 px above and below, where the client's header and footer cover the screen, over a gradient background. `nav` puts a navigation column beside it.",
      panels: [
        {
          surface: "screen",
          states: [
            { label: "Page with tabs", render: pageShell },
            { label: "A flow, its body centered", render: flowPage },
          ],
        },
      ],
      examples: [
        {
          title: "A page with a back button and tabs",
          code: `import { ShPageShell, ShPillTabs } from "@shelveslabs/ui";

<ShPageShell
  title="Weather Station"
  onBack={close}
  backLabel="Back"
  tabs={<ShPillTabs tabs={tabs} active={tab} onChange={setTab} />}
>
  {content}
</ShPageShell>;`,
        },
      ],
    },
    {
      name: "ShCollapsible",
      entry: ".",
      summary:
        "A section that folds, drawn by the library alone: a focusable header with an icon, the title in spaced uppercase, a count, an optional ✓ or ✗ for what it holds (named in words) and ▲/▼, open or closed. It is flat in the Quick Access menu and the sidecar and boxed on settings pages, where its rows become cards. Closed, its content is not rendered.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Open", render: () => updates(true) },
            { label: "Closed", render: () => updates(false) },
            {
              label: "Focus on the header",
              focus: ".sh-collapsible__header",
              render: () => updates(false),
            },
            { label: "With tag", render: () => updates(false, true) },
            {
              label: "With status",
              render: () => (
                <>
                  <ShCollapsible
                    title="Rules"
                    status="ok"
                    statusLabel="Valid"
                    defaultOpen={false}
                  />
                  <ShCollapsible
                    title="Filters"
                    status="danger"
                    statusLabel="Has errors"
                    defaultOpen={false}
                  />
                </>
              ),
            },
          ],
        },
        {
          surface: "page",
          states: [
            {
              label: "Boxed, focus on a row",
              inset: true,
              focus: ".sh-collapsible__content .sh-row",
              render: () => (
                <ShCollapsible title="Behavior" count={2} variant="box">
                  <ShToggleRow label="Open on the last shelf" checked onChange={noop} />
                  <ShToggleRow label="Show playtime" checked={false} onChange={noop} />
                </ShCollapsible>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Fold a group of rows",
          code: `import { ShCollapsible, ShToggleRow } from "@shelveslabs/ui";

<ShCollapsible title="Updates" count={2} defaultOpen={false}>
  <ShToggleRow label="Check on start" checked={checked} onChange={setChecked} />
</ShCollapsible>;`,
        },
        {
          title: "Show the state of what is inside",
          code: `<ShCollapsible title="Filters" status="danger" statusLabel="Has errors" />;`,
        },
      ],
    },
    {
      name: "ShKeptSection",
      with: ["createShSectionMemory"],
      entry: ".",
      summary:
        "A folding section that opens as the user left it last time, kept by `id` in a memory the plugin creates once over the place it chooses: device storage, settings or the session only. Until the user chooses, it opens as declared. The memory reads its place once, and a choice made before that read stands.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "One opened by the user, one as declared", render: keptSections },
            {
              label: "Focus on the header",
              focus: ".sh-collapsible__header",
              render: keptSections,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Remember what the user opened",
          code: `import { ShKeptSection, createShSectionMemory } from "@shelveslabs/ui";

const memory = createShSectionMemory({
  get: (key) => localStorage.getItem(key),
  set: (key, value) => localStorage.setItem(key, String(value)),
});

<ShKeptSection id="tools" memory={memory} title="Tools" defaultOpen={false}>
  {rows}
</ShKeptSection>;`,
        },
      ],
    },
    {
      name: "ShQamHeader",
      entry: ".",
      summary:
        "The title of a Quick Access panel as the client draws it, with the library's square icon buttons at the end, the same size in both densities, and an optional count. Under the title goes whatever the plugin puts there: a state, a main switch, chips.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Title and buttons", render: header },
            { label: "Focus on a button", focus: ".sh-btn:nth-child(2)", render: header },
            {
              label: "With content",
              render: () => (
                <ShQamHeader title="Weather Station">
                  <ShStatusLine state="ok" label="Up to date" detail="Checked 23 min ago" />
                </ShQamHeader>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Title the panel with icon buttons",
          code: `import { ShIcon, ShQamHeader } from "@shelveslabs/ui";

<ShQamHeader
  title="Weather Station"
  actions={[
    { id: "logs", icon: <ShIcon name="logs" />, label: "Logs", onActivate: openLogs },
  ]}
/>;`,
        },
      ],
    },
    {
      name: "ShPanelTitle",
      entry: ".",
      summary:
        "The name over a panel in a tab of the plugin's own, on one line in the size of the client's tab titles. Controls after it end where the panel's rows end; a long name gives way to them.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Name", render: () => <ShPanelTitle title="Weather Station" /> },
            {
              label: "With a button",
              render: () => (
                <ShPanelTitle title="Weather Station">
                  <ShButton
                    shape="square"
                    icon={<ShIcon name="sliders" />}
                    ariaLabel="Settings"
                    onActivate={noop}
                  />
                </ShPanelTitle>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Name the panel above its rows",
          code: `import { ShButton, ShIcon, ShPanelTitle } from "@shelveslabs/ui";

<ShPanelTitle title="Weather Station">
  <ShButton
    shape="square"
    icon={<ShIcon name="sliders" />}
    ariaLabel="Settings"
    onActivate={openSettings}
  />
</ShPanelTitle>;`,
        },
      ],
    },
    {
      name: "ShActionGroup",
      entry: ".",
      summary:
        'Icon buttons in one horizontal group, each named by its label, which is also the text of A in the footer. They are square by default, like the Quick Access header; `fill` splits the width, like the bar under a list; `compact` makes them smaller at the end of a row, which stays one line high; `variant="round"` suits a page header.',
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Bar that splits the width",
              inset: true,
              render: () => <ShActionGroup fill actions={tools} />,
            },
            {
              label: "Focus on a button",
              inset: true,
              focus: ".sh-btn:nth-child(2)",
              render: () => <ShActionGroup fill actions={tools} />,
            },
            {
              label: "At the end of a row",
              render: () => (
                <ShRow
                  label="Before the update"
                  description="12 Dec · 4 shelves"
                  after={<ShActionGroup compact actions={rowActions} />}
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "A bar of icon buttons under a list",
          code: `import { ShActionGroup, ShIcon } from "@shelveslabs/ui";

<ShActionGroup
  fill
  actions={[
    { id: "add", icon: <ShIcon name="plus" />, label: "Add shelf", onActivate: add },
    { id: "reset", icon: <ShIcon name="refresh" />, label: "Reset shelves", onActivate: reset },
  ]}
/>;`,
        },
      ],
    },
    {
      name: "ShSideNav",
      entry: "./overlays",
      summary:
        "A column over the whole screen, at the edge, with the Settings navigation items over a shadow that fades toward the middle. The client does not move focus there, so the column does: up and down over the items that are not disabled, wrapping at the ends, and it opens with focus on the given item. B, the direction away from the edge or a tap outside the column close it.",
      panels: [
        {
          surface: "screen",
          states: [
            { label: "Open on the current item", render: sideNav },
            {
              label: "Focus on another item",
              focus: ".sh-nav-item:nth-of-type(4)",
              render: sideNav,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Open a navigation column over the screen",
          code: `import { ShSideNav } from "@shelveslabs/ui/overlays";

<ShSideNav
  label="Shelves"
  items={[
    { id: "recent", label: "Recently played" },
    { id: "favourites", label: "Favourites" },
  ]}
  current={current}
  onPick={pick}
  onClose={close}
/>;`,
        },
      ],
    },
    {
      name: "ShOverlaySearch",
      entry: "./overlays",
      summary:
        "A search over the whole screen, a third of the way down, with the client's search field and the results as menu items under it. The field takes focus on open; the search fires on Enter or by itself a moment after the last change (`searchAfter`), and up and down move between the field and the results, wrapping at the ends. B and any buttons the plugin adds close it.",
      panels: [
        {
          surface: "screen",
          states: [
            { label: "Focus on the field", focus: ".sh-search__field", render: overlaySearch },
            {
              label: "Focus on a result",
              focus: ".sh-choice:nth-child(2)",
              render: overlaySearch,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Search over the whole screen",
          code: `import { ShOverlaySearch } from "@shelveslabs/ui/overlays";

<ShOverlaySearch
  label="Search"
  value={query}
  onChange={setQuery}
  results={results}
  resultsLabel="Results"
  onPick={open}
  onClose={close}
/>;`,
        },
      ],
    },
    {
      name: "ShItemCard",
      entry: ".",
      summary:
        "A list card: a title with a coloured tag, a subtitle, a short text and round actions, each one a focus stop. Focused, it takes the lighter panel of the client's card picker; the chosen one carries the client's green check.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Rest", inset: true, render: () => shelfCard() },
            {
              label: "Focused",
              inset: true,
              focus: ".sh-item-card__main",
              render: () => shelfCard(),
            },
            {
              label: "Focus on an action",
              inset: true,
              focus: ".sh-item-card__actions .sh-circle-btn:first-child",
              render: () => shelfCard(),
            },
            { label: "Chosen", inset: true, render: () => shelfCard({ selected: true }) },
            { label: "Dimmed", inset: true, render: () => shelfCard({ dim: true }) },
          ],
        },
      ],
      examples: [
        {
          title: "A card with actions",
          code: `import { ShCircleButton, ShIcon, ShItemCard, ShTag } from "@shelveslabs/ui";

<ShItemCard
  title="Recently played"
  tag={<ShTag label="Library" tone="accent" />}
  subtitle="12 games · on Home"
  onActivate={edit}
  actions={
    <ShCircleButton icon={<ShIcon name="trash" />} label="Delete" tone="danger" onActivate={remove} />
  }
/>;`,
        },
      ],
    },
    {
      name: "ShTile",
      with: ["ShTileGrid"],
      entry: ".",
      summary:
        "A choice tile with an art strip or an icon, a title with a tag and a description on up to two lines. The chosen tile carries the check and only activation changes it, and the focused one takes the light panel of the client's card picker. `ShTileGrid` fits as many columns as the width allows, 180 px at least by default, and the client navigates it as a grid.",
      panels: [
        {
          surface: "page",
          states: [
            {
              label: "Chosen, focused and disabled",
              inset: true,
              focus: ".sh-tile:nth-child(2)",
              render: sourceTiles,
            },
            { label: "With icon", inset: true, render: iconTiles },
            { label: "Row layout", inset: true, render: rowTiles },
            { label: "Two tiles that fill the line", inset: true, render: filledTiles },
          ],
        },
      ],
      examples: [
        {
          title: "Choose one of a few tiles",
          code: `import { ShTile, ShTileGrid } from "@shelveslabs/ui";

<ShTileGrid minWidth={160} label="Source">
  <ShTile title="Library" description="A section of your library" selected onActivate={pickLibrary} />
  <ShTile title="Collection" description="One of your collections" onActivate={pickCollection} />
</ShTileGrid>;`,
        },
      ],
    },
    {
      name: "ShSidecarTabs",
      with: ["ShSidecarPanel"],
      entry: ".",
      summary:
        "The sidecar bar: back, the client's tabs with the grey count inside, and icon actions; tabs that do not fit scroll sideways. `ShSidecarPanel` is the column: the bar, a toolbar strip and the scrolling body, one vertical group where L1 and R1 switch the tab. With `inset`, the body keeps content that has no side inset of its own a row's inset from the edges.",
      panels: [
        {
          surface: "sidecar",
          states: [
            { label: "Bar", render: sidecarTabs },
            { label: "Focus on a tab", focus: ".sh-tab:nth-child(2)", render: sidecarTabs },
            {
              label: "Column",
              render: () => (
                <ShSidecarPanel
                  tabs={sidecarTabs()}
                  toolbar={<ShChip label="Weather Station" selected onActivate={noop} />}
                  ariaLabel="Side panel"
                >
                  <ShKeyValue
                    items={[
                      { key: "version", label: "Version", value: "1.2.0" },
                      { key: "backend", label: "Backend", value: "active · pid 4182" },
                    ]}
                  />
                </ShSidecarPanel>
              ),
            },
            {
              label: "Inset body",
              render: () => (
                <ShSidecarPanel tabs={sidecarTabs()} ariaLabel="Side panel" inset>
                  <ShButton onActivate={noop}>Restart the backend</ShButton>
                </ShSidecarPanel>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "A sidecar with its tabs",
          code: `import { ShSidecarPanel, ShSidecarTabs } from "@shelveslabs/ui";

<ShSidecarPanel
  tabs={
    <ShSidecarTabs
      onBack={close}
      backLabel="Close"
      tabs={[
        { id: "plugin", label: "Weather Station" },
        { id: "logs", label: "Logs" },
      ]}
      active={tab}
      onChange={setTab}
    />
  }
>
  {content}
</ShSidecarPanel>;`,
        },
      ],
    },
    {
      name: "ShSidecarColumn",
      with: ["elementSpace"],
      entry: ".",
      summary:
        "A column in a box the plugin gives, on either side of the panel, followed as the box moves, resizes or goes. It draws in place, inside the panel's page, where the D-pad reaches it. Focus goes in when it opens and back when it goes, B closes it, up and down stop at its ends, and the plugin says which sides lead out. `elementSpace` gives the space of an element of the plugin's; here it is the sample itself, so the column takes the sample's size.",
      panels: [
        { surface: "wide", states: [{ label: "A crew and a conversation", render: column }] },
      ],
      examples: [
        {
          title: "A column beside the Quick Access panel",
          code: `import { ShSidecarColumn, ShSidecarPanel } from "@shelveslabs/ui";

<ShSidecarColumn space={space} label="Crew" onClose={close} exits={["right"]} onLeave={backToPanel}>
  <ShSidecarPanel tabs={tabs}>{body}</ShSidecarPanel>
</ShSidecarColumn>;`,
        },
        {
          title: "A column that fills an element",
          code: `import { ShSidecarColumn, elementSpace } from "@shelveslabs/ui";

// The element holds the column's fixed box, as one with contain: layout does.
const space = elementSpace(root);

<ShSidecarColumn space={space} label="Crew" onClose={close}>
  {body}
</ShSidecarColumn>;`,
        },
      ],
    },
    {
      name: "ShListDetail",
      entry: ".",
      summary:
        "A list and the item it opens, side by side when the piece is wide enough and one over the other when not. B in the detail goes back one level and the focus returns to the item it came from, by id.",
      panels: [
        {
          surface: "screen",
          states: [
            { label: "Side by side", render: () => crewAndChat() },
            { label: "Nothing open", render: () => crewAndChat(false) },
          ],
        },
        { surface: "sidecar", states: [{ label: "Narrow", render: () => crewAndChat() }] },
      ],
      examples: [
        {
          title: "A crew and the open conversation",
          code: `import { ShListDetail } from "@shelveslabs/ui";

<ShListDetail
  list={crewList}
  detail={open ? <Conversation id={open} /> : undefined}
  placeholder="Pick someone to talk to"
  onBack={() => setOpen(undefined)}
  backTo={open}
/>;`,
        },
      ],
    },
    {
      name: "ShEntryRow",
      with: ["ShEntryList"],
      entry: ".",
      summary:
        "An item that opens: icon, name, version or state in words, the state dot, the eye when the item can be shown or hidden (`toggle`) and the arrow. `ShEntryList` is the list that A opens and X reorders, with a retry for the one that failed and the row's ≡ menu. The name stays on one line, cut with an ellipsis when it does not fit, also when focused.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "States", render: pluginStates },
            {
              label: "Focused and selected",
              focus: ".sh-row__main",
              render: () => plugin("ok", "Weather Station", "1.2.0", "#2f6fd6", { selected: true }),
            },
            {
              label: "Focus on the eye",
              focus: ".sh-circle-btn",
              render: () => plugin("ok", "Weather Station", "1.2.0", "#2f6fd6"),
            },
            { label: "List, with retry", render: pluginList },
            {
              label: "Name that does not fit, focused",
              focus: ".sh-row__main",
              render: () =>
                plugin("ok", "Weather Station for the Backyard and the Roof", "1.2.0", "#2f6fd6"),
            },
          ],
        },
      ],
      examples: [
        {
          title: "A row that opens a page",
          code: `import { ShEntryRow, ShIcon } from "@shelveslabs/ui";

<ShEntryRow
  icon={<ShIcon name="sliders" />}
  name="Weather Station"
  subtitle="1.2.0"
  onOpen={open}
/>;`,
        },
        {
          title: "A list the user can reorder",
          code: `import { ShEntryList } from "@shelveslabs/ui";

<ShEntryList
  entries={entries}
  texts={{
    grab: "Move",
    drop: "Drop",
    cancel: "Cancel",
    up: "Up",
    down: "Down",
    open: "Open",
    menu: "Options",
  }}
  onOpen={open}
  onReorder={setOrder}
  label="Plugins"
/>;`,
        },
      ],
    },
    {
      name: "ShHero",
      entry: ".",
      summary:
        "The detail strip of any page (its main entry): a large tile, the name, meta, tags and the actions of whoever uses it.",
      panels: [
        {
          surface: "page",
          states: [{ label: "Detail strip", inset: true, render: hero }],
        },
      ],
      examples: [
        {
          title: "The strip at the top of a detail page",
          code: `import { ShButton, ShHero, ShIcon } from "@shelveslabs/ui";

<ShHero
  title="Clock Overlay"
  icon={<ShIcon name="bell" />}
  meta="Example Studio · MIT"
  aside={
    <ShButton variant="primary" onActivate={install}>
      Install
    </ShButton>
  }
/>;`,
        },
      ],
    },
    {
      name: "ShIdentity",
      with: ["ShCapabilityList"],
      entry: ".",
      summary:
        "An item's identity (tile, name, one meta line, tags), and a package's capability list built on `ShKeyValue`: the user's words at the start, the declared id at the end, each item a focus stop.",
      panels: [
        {
          surface: "sidecar",
          states: [
            {
              label: "Identity",
              render: () => (
                <ShIdentity
                  title="Weather Station"
                  icon={<ShIcon name="sliders" />}
                  iconBg="#2f6fd6"
                  meta="1.2.0 · Example Studio"
                  tags={
                    <>
                      <ShBadge kind="native" label="Native" />
                      <ShBadge kind="factory" label="Shelves Labs" />
                    </>
                  }
                />
              ),
            },
            { label: "Capabilities", render: capabilities },
            {
              label: "Focus on a capability",
              focus: ".sh-caps__row:nth-child(2)",
              render: capabilities,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Name an item",
          code: `import { ShIcon, ShIdentity } from "@shelveslabs/ui";

<ShIdentity title="Weather Station" icon={<ShIcon name="sliders" />} meta="1.2.0 · Example Studio" />;`,
        },
        {
          title: "List what a package can do",
          code: `import { ShCapabilityList } from "@shelveslabs/ui";

<ShCapabilityList
  ariaLabel="What it can do"
  items={[
    { id: "device.battery", label: "Read the battery level" },
    { id: "network", label: "Reach the network", note: "Only the addresses it declares" },
  ]}
/>;`,
        },
      ],
    },
    {
      name: "ShGroupTile",
      client: "the client's collection tile",
      entry: ".",
      summary:
        "The tile of a group of items, like the client's collection: the group colour (the collection's by default), the name, the count written by the caller and up to four item images. Focus is a 2 px white ring.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Rest and long name", inset: true, render: groupTiles },
            {
              label: "Focused",
              inset: true,
              focus: ".sh-group-tile:nth-child(1)",
              render: groupTiles,
            },
          ],
        },
      ],
      examples: [
        {
          title: "A tile for a group",
          code: `import { ShGroupTile } from "@shelveslabs/ui";

<ShGroupTile name="Co-op" count="5 games" color="#3a5a40" onActivate={open} />;`,
        },
      ],
    },
    {
      name: "ShShelf",
      client: "the client's item row",
      entry: ".",
      summary:
        "A row of items (art boxes, tiles, group tiles), each at the size the caller gives. The backdrop art, usually the focused item's, sits behind the row, and the focused item rises with the elevation shadow.",
      panels: [
        {
          surface: "screen",
          states: [
            { label: "Rest", render: shelf },
            {
              label: "Focus on the second item",
              focus: ".sh-art-box:nth-child(2)",
              render: shelf,
            },
          ],
        },
      ],
      examples: [
        {
          title: "A row of items",
          code: `import { ShGroupTile, ShShelf } from "@shelveslabs/ui";

<ShShelf label="Collections" backdrop="linear-gradient(135deg, #1c3b6b, #12233f)">
  <ShGroupTile name="Weekend games" count="12 games" onActivate={openWeekend} />
  <ShGroupTile name="Co-op" count="5 games" onActivate={openCoop} />
</ShShelf>;`,
        },
      ],
    },
  ],
};
