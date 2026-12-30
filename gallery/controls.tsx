import { ShNumberField, ShTimeField } from "@shelveslabs/ui";
import { useId } from "react";
import {
  ShButton,
  ShButtonSet,
  ShCircleButton,
  ShComboRow,
  ShDeclaredSettings,
  ShHairline,
  ShIcon,
  ShIndent,
  ShIconTile,
  ShLaunchButton,
  ShNavRow,
  ShResultRow,
  ShRow,
  ShSearchField,
  ShSection,
  ShSliderRow,
  ShTextBox,
  ShTextField,
  ShTickRow,
  ShToggleRow,
  ShValueRow,
} from "@shelveslabs/ui";
import type { ShComboKey, ShSettingsDeclaration, ShSettingsPort, ShState } from "@shelveslabs/ui";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

const restart = () => <ShRow label="Restart the plugin" onActivate={noop} />;

// A label too long for one line of the panel.
const LONG = "Hold every update until no game is open on the device";

// Values that do not fit on their labels' line in the panel.
const GREETING = "Hello, traveler, from the backend at 12:34:56";
const PLUGIN_ID = "io.github.shelveslabs.example-full-plugin";

const greetingRow = () => <ShValueRow label="Last greeting" value={GREETING} focusable />;
const idRow = () => <ShValueRow label="Plugin id" value={PLUGIN_ID} mono focusable />;

const longRow = () => <ShRow label={LONG} control={<ShIcon name="chevron" />} onActivate={noop} />;

const withEye = () => (
  <ShRow
    label="Weather Station"
    description="1.2.0"
    onActivate={noop}
    after={
      <ShCircleButton icon={<ShIcon name="eye" />} label="Show tab" pressed onActivate={noop} />
    }
  />
);

const toggle = (checked: boolean, disabled = false) => (
  <ShToggleRow
    label="Enable shelves on Home"
    checked={checked}
    disabled={disabled}
    onChange={noop}
  />
);

const longToggle = () => (
  <ShToggleRow label="Update the plugins by themselves" checked onChange={noop}>
    <ShToggleRow label={LONG} checked={false} onChange={noop} />
    <ShToggleRow
      label="Other sources too"
      description="Plugins from sources that the catalog does not check"
      checked
      onChange={noop}
    />
  </ShToggleRow>
);

const hubRow = (state: ShState, subtitle: string, stateLabel: string) => (
  <ShNavRow
    icon={<ShIconTile icon={<ShIcon name="sliders" />} />}
    label="Plugins"
    description={subtitle}
    state={state}
    stateLabel={stateLabel}
    line="top"
    onActivate={noop}
  />
);

const slider = (
  extra: {
    label?: string;
    minLabel?: string;
    maxLabel?: string;
    disabled?: boolean;
    layout?: "inline";
  } = {},
) => (
  <ShSliderRow
    label="Logo size"
    value={120}
    min={50}
    max={200}
    step={10}
    formatValue={(v) => `${v}%`}
    onChange={noop}
    {...extra}
  />
);

const variants = (disabled = false) => (
  <div className="gallery-line">
    <ShButton onActivate={noop} disabled={disabled}>
      Refresh
    </ShButton>
    <ShButton variant="primary" onActivate={noop} disabled={disabled}>
      Install
    </ShButton>
    <ShButton variant="danger" onActivate={noop} disabled={disabled}>
      Uninstall
    </ShButton>
    <ShButton variant="ghost" onActivate={noop} disabled={disabled}>
      Later
    </ShButton>
  </div>
);

function StationName(p: { value?: string; description?: string }) {
  const id = useId();
  return (
    <ShSection>
      <ShTextField
        id={id}
        label="Station name"
        description={p.description}
        value={p.value ?? ""}
        placeholder="Home"
        onChange={noop}
      />
    </ShSection>
  );
}

const search = (value = "", clear = false) => (
  <ShSearchField
    label="Search toggles"
    placeholder="Search toggles"
    value={value}
    clearLabel={clear ? "Clear" : undefined}
    onChange={noop}
  />
);

const sources = () => <ShNavRow label="Sources" meta="2 on" onActivate={noop} />;

const circles = (disabled = false) => (
  <div className="gallery-line">
    <ShCircleButton
      icon={<ShIcon name="eye" />}
      label="Show tab"
      pressed
      disabled={disabled}
      onActivate={noop}
    />
    <ShCircleButton
      icon={<ShIcon name="refresh" />}
      label="Refresh"
      round
      disabled={disabled}
      onActivate={noop}
    />
    <ShCircleButton
      icon={<ShIcon name="trash" />}
      label="Delete"
      tone="danger"
      disabled={disabled}
      onActivate={noop}
    />
    <ShCircleButton
      icon={<ShIcon name="back" />}
      label="Back"
      size="lg"
      disabled={disabled}
      onActivate={noop}
    />
  </div>
);

const declaration: ShSettingsDeclaration = {
  sections: [
    {
      id: "general",
      label: "General",
      fields: [
        { id: "forecast", type: "toggle", label: "Show the forecast", default: true },
        {
          id: "units",
          type: "select",
          label: "Units",
          default: "metric",
          options: [
            { value: "metric", label: "Metric" },
            { value: "imperial", label: "Imperial" },
          ],
        },
        {
          id: "refresh",
          type: "slider",
          label: "Refresh every",
          description: "Minutes",
          default: 15,
          min: 5,
          max: 60,
          step: 5,
        },
      ],
    },
    {
      id: "advanced",
      label: "Advanced",
      fields: [{ id: "station", type: "text", label: "Station name", default: "Home" }],
    },
  ],
};

// Holds nothing: every field shows its declared default.
const port: ShSettingsPort = {
  get: () => ({}),
  set: () => ({ status: "ok" }),
  subscribe: () => noop,
};

const buttonSet = (
  extra: { align?: "start" | "center" | "end"; gap?: "wide"; fill?: boolean } = {},
) => (
  <ShButtonSet {...extra}>
    <ShButton onActivate={noop}>Cancel</ShButton>
    <ShButton variant="primary" onActivate={noop}>
      Save
    </ShButton>
  </ShButtonSet>
);

const launch = (
  state: "play" | "install" | "update" | "busy",
  label: string,
  extra: { progress?: number; disabled?: boolean } = {},
) => <ShLaunchButton state={state} label={label} onActivate={noop} {...extra} />;

const launchSet = (disabled = false) => (
  <div className="gallery-line">
    {launch("play", "Play", { disabled })}
    {launch("install", "Install", { disabled })}
    {launch("update", "Update", { disabled })}
  </div>
);

// A stand-in for a game's art, so a long title is not drawn over the art too.
const ART =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='1' y2='1'%3E%3Cstop stop-color='%231c3b6b'/%3E%3Cstop offset='1' stop-color='%2312233f'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='16' height='9' fill='url(%23g)'/%3E%3C/svg%3E";

const resultRow = (title = "Starfall Voyage", image?: string) => (
  <ShResultRow
    title={title}
    image={image}
    icon={<ShIcon name="logs" />}
    detail="Installed, 22 h played"
    meta="Today"
    onActivate={noop}
  />
);

const combo = (keys: ShComboKey[]) => (
  <ShComboRow
    label="Open the store"
    description="Hold the buttons together"
    combo={keys}
    comboLabel={keys.length ? "Steam and A" : undefined}
    unsetLabel="Not set"
    actions={[
      { id: "capture", label: "Change", onActivate: noop },
      { id: "clear", label: "Clear", onActivate: noop, disabled: keys.length === 0 },
      { id: "default", label: "Default", onActivate: noop },
    ]}
  />
);

const tickRows = (extra: { disabled?: boolean } = {}) => (
  <>
    <ShTickRow label="Recently played" checked onChange={noop} {...extra} />
    <ShTickRow label="Favorites" checked={false} onChange={noop} {...extra} />
  </>
);

export const controls: GalleryFamily = {
  id: "controls",
  title: "controls",
  summary:
    "Rows, switches, sliders, buttons and fields. The toggle row, slider row, button and text field have wrappers in `./client` that draw the client's own component when the host lends it and the library's otherwise.",
  entries: [
    {
      name: "ShRow",
      with: ["ShIndent"],
      client: "the client's field row",
      entry: ".",
      summary:
        "The base row: icon, label, short description and a control at the end inside the area A activates, with buttons after it as their own focus stops. `selected` marks the current place, `indent` nests up to three levels, and `ShIndent` sets the level for every row inside it. A label that does not fit wraps onto as many lines as it needs and nothing moves with focus; it stays on one line, cut with an ellipsis, only when less than 120 px is left for it beside the control.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Rest", render: restart },
            { label: "Focused", focus: ".sh-row", render: restart },
            {
              label: "With icon and description",
              render: () => (
                <ShRow
                  icon={<ShIcon name="download" />}
                  label="Updates"
                  description="2 ready to install"
                  onActivate={noop}
                />
              ),
            },
            {
              label: "Selected",
              render: () => <ShRow label="Weather Station" selected onActivate={noop} />,
            },
            {
              label: "Disabled",
              render: () => <ShRow label="Roll back to 1.1.0" disabled onActivate={noop} />,
            },
            {
              label: "Dimmed",
              render: () => <ShRow label="Hidden shelves" dim onActivate={noop} />,
            },
            {
              label: "Indent 1 and 2",
              render: () => (
                <>
                  <ShRow label="Hide when empty" indent={1} onActivate={noop} />
                  <ShRow label="Only on weekends" indent={2} onActivate={noop} />
                </>
              ),
            },
            {
              label: "Indent from ShIndent, two levels",
              render: () => (
                <>
                  <ShRow label="Shelves on Home" onActivate={noop} />
                  <ShIndent level={1}>
                    <ShRow label="Hide when empty" onActivate={noop} />
                    <ShRow label="Show the count" onActivate={noop} />
                    <ShIndent level={2}>
                      <ShRow label="Only above 10" onActivate={noop} />
                    </ShIndent>
                  </ShIndent>
                </>
              ),
            },
            { label: "Button after the row", render: withEye },
            {
              label: "Focus on the button after the row",
              focus: ".sh-row__after .sh-circle-btn",
              render: withEye,
            },
            { label: "Label that does not fit", render: longRow },
            { label: "Label that does not fit, focused", focus: ".sh-row", render: longRow },
          ],
        },
        {
          surface: "page",
          states: [
            { label: "On a page", render: restart },
            { label: "Focused", focus: ".sh-row", render: restart },
          ],
        },
      ],
      examples: [
        {
          title: "Show a row that does something",
          code: `import { ShRow } from "@shelveslabs/ui";

<ShRow label="Restart the plugin" description="Takes a few seconds" onActivate={restart} />`,
        },
        {
          title: "Nest rows with an indent",
          code: `import { ShIndent, ShRow } from "@shelveslabs/ui";

<ShIndent level={1}>
  <ShRow label="Show the forecast" onActivate={showForecast} />
  <ShRow label="Units" onActivate={chooseUnits} />
</ShIndent>`,
        },
      ],
    },
    {
      name: "ShValueRow",
      client: "the client's label-and-value row",
      entry: ".",
      summary:
        "A row with a value at the end: plain text, monospaced for state readouts, or in the list's box with an arrow (`pill`) for a row that opens a choice. A text value stays at the end while label and value fit on one line; when they do not, it drops under the label, at the row's width, and breaks by word. The description counts as part of the label up to 120 px: a longer one wraps beside the value.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Text",
              render: () => <ShValueRow label="Profile" value="Default" focusable />,
            },
            {
              label: "Focused",
              focus: ".sh-row",
              render: () => <ShValueRow label="Profile" value="Default" focusable />,
            },
            {
              label: "Monospaced",
              render: () => <ShValueRow label="Client build" value="1794536281" mono focusable />,
            },
            {
              label: "In the box, focused",
              focus: ".sh-row",
              render: () => <ShValueRow label="Text size" value="Medium" pill onActivate={noop} />,
            },
            {
              label: "Label that does not fit",
              render: () => <ShValueRow label={LONG} value="Default" focusable />,
            },
            { label: "Value that does not fit", render: greetingRow },
            { label: "Value that does not fit, focused", focus: ".sh-row", render: greetingRow },
            { label: "Id that does not fit", render: idRow },
            {
              label: "Label and value that do not fit",
              render: () => <ShValueRow label={LONG} value={GREETING} focusable />,
            },
            {
              label: "Long description, short value",
              render: () => (
                <ShValueRow
                  label="Profile"
                  description="Used while no game is open, and until a game picks its own"
                  value="Default"
                  focusable
                />
              ),
            },
          ],
        },
        {
          surface: "sidecar",
          states: [
            { label: "In the side column, the same value", render: greetingRow },
            { label: "In the side column, the same id", render: idRow },
          ],
        },
      ],
      examples: [
        {
          title: "Show a value at the end of a row",
          code: `import { ShValueRow } from "@shelveslabs/ui";

<ShValueRow label="Plugin id" value={pluginId} mono focusable />`,
        },
        {
          title: "Open a choice from a row",
          code: `import { ShValueRow } from "@shelveslabs/ui";

<ShValueRow label="Units" value="Metric" pill onActivate={openUnits} />`,
        },
      ],
    },
    {
      name: "ShToggleRow",
      with: ["ShSwitch"],
      client: "the client's switch and switch row",
      entry: ".",
      parts: [{ name: "ToggleRow", entry: "./client" }],
      summary:
        "A row announced as a switch; its child rows show one level deeper while it is on. When focused, the off track darkens and the knob grows with a grey border, in a grey ring. A label that does not fit wraps beside the switch, which stays level with the label's first line in a panel and at the row's middle elsewhere. `ShSwitch` is the drawing alone.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Off", render: () => toggle(false) },
            { label: "On", render: () => toggle(true) },
            { label: "Focused, off", focus: ".sh-row", render: () => toggle(false) },
            { label: "Focused, on", focus: ".sh-row", render: () => toggle(true) },
            { label: "Disabled", render: () => toggle(true, true) },
            {
              label: "With child rows",
              render: () => (
                <ShToggleRow label="Smart shelves" checked onChange={noop}>
                  <ShToggleRow label="Show at the bottom" checked={false} onChange={noop} />
                  <ShToggleRow label="Surprise Me" checked onChange={noop} />
                </ShToggleRow>
              ),
            },
            { label: "Label that does not fit, with child rows", render: longToggle },
            {
              label: "Label that does not fit, focused",
              focus: ".sh-row-children .sh-row:first-child",
              render: longToggle,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Turn a setting on and off",
          code: `import { ShToggleRow } from "@shelveslabs/ui";

<ShToggleRow label="Show the forecast" checked={value} onChange={setValue} />`,
        },
        {
          title: "Show rows only while the toggle is on",
          code: `import { ShToggleRow } from "@shelveslabs/ui";

<ShToggleRow label="Update by themselves" checked={value} onChange={setValue}>
  <ShToggleRow label="Other sources too" checked={other} onChange={setOther} />
</ShToggleRow>`,
        },
        {
          title: "Draw a switch inside another row",
          code: `import { ShRow, ShSwitch } from "@shelveslabs/ui";

<ShRow label="Show the forecast" control={<ShSwitch checked={value} />} onActivate={toggle} />`,
        },
        {
          title: "Use the client's own switch row when the host lends it",
          code: `import { ToggleRow } from "@shelveslabs/ui/client";

<ToggleRow label="Show the forecast" checked={value} onChange={setValue} />`,
        },
      ],
    },
    {
      name: "ShSliderRow",
      client: "the client's slider and slider row",
      entry: ".",
      parts: [{ name: "SliderRow", entry: "./client" }],
      summary:
        "Label and value on the first line, the track, and the end marks under it, white while the row is focused; in the library's own look the end marks sit beside the track, in light grey. `layout` set to `inline` puts the track at the row's end, between label and value, with no end marks. Left and right move the value by one increment and at an end the press passes on; the pointer drags the track. A label that does not fit wraps, and the value stays whole on the first line's baseline.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Rest", render: () => slider() },
            { label: "Focused", focus: ".sh-row__main", render: () => slider() },
            {
              label: "Named end marks",
              render: () => slider({ minLabel: "Small", maxLabel: "Large" }),
            },
            { label: "Disabled", render: () => slider({ disabled: true }) },
            {
              label: "Label that does not fit",
              render: () => slider({ label: "Size of the logo over the art of each game" }),
            },
          ],
        },
        {
          surface: "page",
          states: [
            { label: "Inline", render: () => slider({ layout: "inline" }) },
            {
              label: "Inline, focused",
              focus: ".sh-row__main",
              render: () => slider({ layout: "inline" }),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Choose a number on a range",
          code: `import { ShSliderRow } from "@shelveslabs/ui";

<ShSliderRow
  label="Logo size"
  value={value}
  min={50}
  max={200}
  formatValue={(v) => v + "%"}
  onChange={setValue}
/>`,
        },
        {
          title: "Put the track at the end of the row",
          code: `import { ShSliderRow } from "@shelveslabs/ui";

<ShSliderRow label="Volume" value={value} min={0} max={100} layout="inline" onChange={setValue} />`,
        },
        {
          title: "Use the client's own slider row when the host lends it",
          code: `import { SliderRow } from "@shelveslabs/ui/client";

<SliderRow label="Logo size" value={value} min={50} max={200} onChange={setValue} />`,
        },
      ],
    },
    {
      name: "ShButton",
      client: "the client's button and icon button",
      entry: ".",
      parts: [{ name: "ActionButton", entry: "./client" }],
      summary:
        "The client's button, 40 px tall in the native look, white at 15 % with a radius of 2: secondary, primary, danger and ghost. Primary rests like any button and takes the accent only when focused; the others turn white with dark text, and danger fills with red. `shape` makes it square for an icon alone (`ariaLabel` is required) or wide for dialogs, and `count` draws a counter inside.",
      panels: [
        {
          surface: "inline",
          states: [
            { label: "Variants", render: () => variants() },
            { label: "Focused", focus: ".sh-btn", render: () => variants() },
            { label: "Disabled", render: () => variants(true) },
            {
              label: "Square, counter, icon and text",
              render: () => (
                <div className="gallery-line">
                  <ShButton
                    shape="square"
                    icon={<ShIcon name="bell" />}
                    ariaLabel="Notifications"
                    onActivate={noop}
                  />
                  <ShButton
                    shape="square"
                    icon={<ShIcon name="bell" />}
                    ariaLabel="Notifications"
                    count={3}
                    onActivate={noop}
                  />
                  <ShButton icon={<ShIcon name="refresh" />} onActivate={noop}>
                    Check now
                  </ShButton>
                </div>
              ),
            },
            {
              label: "Wide",
              render: () => (
                <ShButton shape="wide" onActivate={noop}>
                  Show 4,800 more lines
                </ShButton>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show a button for an action",
          code: `import { ShButton } from "@shelveslabs/ui";

<ShButton variant="primary" onActivate={install}>
  Install
</ShButton>`,
        },
        {
          title: "Show a button with only an icon",
          code: `import { ShButton, ShIcon } from "@shelveslabs/ui";

<ShButton shape="square" icon={<ShIcon name="refresh" />} ariaLabel="Refresh" onActivate={refresh} />`,
        },
        {
          title: "Use the client's own button when the host lends it",
          code: `import { ActionButton } from "@shelveslabs/ui/client";

<ActionButton onActivate={refresh}>Refresh</ActionButton>`,
        },
      ],
    },
    {
      name: "ShTextField",
      with: ["ShField"],
      client: "the client's text field",
      entry: ".",
      parts: [{ name: "TextInput", entry: "./client" }],
      summary:
        "A text field with a label and a description. The box is the focus stop, because the client's navigation does not reach a bare input, and A puts the caret in it. `ShField` labels any control in a dialog or form.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Empty", render: () => <StationName /> },
            { label: "Filled", render: () => <StationName value="Backyard" /> },
            {
              label: "Focused",
              focus: ".sh-input",
              render: () => <StationName value="Backyard" />,
            },
            {
              label: "With description",
              render: () => (
                <StationName value="Backyard" description="Shown on the tab and in the menu" />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Ask for a line of text",
          code: `import { ShTextField } from "@shelveslabs/ui";

<ShTextField id="station" label="Station name" value={value} onChange={setValue} placeholder="Home" />`,
        },
        {
          title: "Label any control with a field",
          code: `import { ShField, ShTextField } from "@shelveslabs/ui";

<ShField label="Station name" description="Shown on the weather page" htmlFor="station">
  <ShTextField id="station" inline label="Station name" value={value} onChange={setValue} />
</ShField>`,
        },
        {
          title: "Use the client's own text input when the host lends it",
          code: `import { TextInput } from "@shelveslabs/ui/client";

<TextInput value={value} onChange={setValue} placeholder="Home" />`,
        },
      ],
    },
    {
      name: "ShSearchField",
      client: "the client's search field",
      entry: ".",
      summary:
        "A search field with an icon and a clear button while there is text. It is its own focus stop and A puts the caret in the field. Enter submits and Escape clears.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Empty", inset: true, render: () => search() },
            { label: "With text", inset: true, render: () => search("dark", true) },
            {
              label: "Focused",
              inset: true,
              focus: ".sh-search",
              render: () => search("dark", true),
            },
            {
              label: "Focused on clear",
              inset: true,
              focus: ".sh-search .sh-circle-btn",
              render: () => search("dark", true),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Filter a list as the user types",
          code: `import { ShSearchField } from "@shelveslabs/ui";

<ShSearchField
  label="Search toggles"
  value={value}
  onChange={setValue}
  clearLabel="Clear"
/>`,
        },
      ],
    },
    {
      name: "ShNavRow",
      entry: ".",
      summary:
        "A row that opens a place: a short text before the chevron (“2 on”, “off”) and the state of what it opens (`state`, `stateLabel`) as a dot before the chevron. `line` set to `top` draws the line above the row, for one that closes a panel.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Rest", render: sources },
            { label: "Focused", focus: ".sh-row", render: sources },
            {
              label: "With icon and description",
              render: () => (
                <ShNavRow
                  icon={<ShIcon name="link" />}
                  label="Sources"
                  description="Shelves Labs and 1 more"
                  meta="2 on"
                  onActivate={noop}
                />
              ),
            },
            {
              label: "With an icon tile and a state",
              render: () => hubRow("ok", "Up to date · 4 plugins", "Up to date"),
            },
            {
              label: "With an icon tile, update ready",
              render: () => hubRow("warning", "Update ready", "Update ready"),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Open a page from a row",
          code: `import { ShNavRow } from "@shelveslabs/ui";

<ShNavRow label="Sources" meta="2 on" onActivate={openSources} />`,
        },
        {
          title: "Show the state of what the row opens",
          code: `import { ShNavRow } from "@shelveslabs/ui";

<ShNavRow label="Updates" state="update" stateLabel="Update ready" onActivate={openUpdates} />`,
        },
      ],
    },
    {
      name: "ShCircleButton",
      entry: ".",
      summary:
        "An icon-only action: a rounded square in rows and cards, a circle with `round`, and large and round in a page header. `pressed` announces a toggle button, such as an eye, and dims the icon while it is off.",
      panels: [
        {
          surface: "inline",
          states: [
            { label: "Rest", render: () => circles() },
            { label: "Focused", focus: ".sh-circle-btn", render: () => circles() },
            {
              label: "On and off",
              render: () => (
                <div className="gallery-line">
                  <ShCircleButton
                    icon={<ShIcon name="eye" />}
                    label="Show tab"
                    pressed
                    onActivate={noop}
                  />
                  <ShCircleButton
                    icon={<ShIcon name="eye-off" />}
                    label="Show tab"
                    pressed={false}
                    onActivate={noop}
                  />
                </div>
              ),
            },
            { label: "Disabled", render: () => circles(true) },
          ],
        },
      ],
      examples: [
        {
          title: "Show an action with only an icon",
          code: `import { ShCircleButton, ShIcon } from "@shelveslabs/ui";

<ShCircleButton icon={<ShIcon name="refresh" />} label="Refresh" onActivate={refresh} />`,
        },
        {
          title: "Show a button that turns on and off",
          code: `import { ShCircleButton, ShIcon } from "@shelveslabs/ui";

<ShCircleButton icon={<ShIcon name="eye" />} label="Show tab" pressed={shown} onActivate={toggleShown} />`,
        },
      ],
    },
    {
      name: "ShDeclaredSettings",
      with: ["ShDeclaredSetting"],
      entry: ".",
      summary:
        "The settings a plugin declares in its manifest, drawn by section, with each value read, observed and written through the host's settings port: switch, list, slider, text and number. A plugin that draws its own settings uses the same component.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Declared sections",
              render: () => <ShDeclaredSettings declaration={declaration} port={port} />,
            },
            {
              label: "A field held disabled",
              render: () => (
                <ShDeclaredSettings
                  declaration={declaration}
                  port={port}
                  disabledFields={{ units: "Set by the active profile" }}
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Draw the settings a manifest declares",
          code: `import { ShDeclaredSettings } from "@shelveslabs/ui";

<ShDeclaredSettings declaration={manifest.settings} port={settings} />`,
        },
        {
          title: "Draw one declared field",
          code: `import { ShDeclaredSetting } from "@shelveslabs/ui";

<ShDeclaredSetting
  field={{ id: "forecast", type: "toggle", label: "Show the forecast", default: true }}
  port={settings}
/>`,
        },
      ],
    },
    {
      name: "ShButtonSet",
      entry: ".",
      summary:
        "The buttons of an action row, aligned to the end (a dialog's footer, an Add under a list), the start or the center. `gap` set to `wide` puts the space between blocks between them; `fill` shares the whole width, as a dialog's pair does. Where the buttons do not fit side by side, the set stacks them at its width and focus moves up and down. In the compact look the buttons shrink their inset, down to none, before stacking; in the native look the label and the full inset hold.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "At the end (default)", render: () => buttonSet() },
            { label: "At the start", render: () => buttonSet({ align: "start" }) },
            { label: "Wide gap", render: () => buttonSet({ gap: "wide" }) },
            { label: "Filling the width", render: () => buttonSet({ fill: true }) },
          ],
        },
        {
          surface: "qam",
          states: [
            {
              label: "In a panel: stacked when it does not fit",
              render: () => (
                <ShButtonSet fill>
                  <ShButton onActivate={noop}>Add a note</ShButton>
                  <ShButton onActivate={noop}>Clear notes</ShButton>
                </ShButtonSet>
              ),
            },
            {
              label:
                "In a section: stacked in the native look, side by side in the compact look with the smaller inset",
              render: () => (
                <ShSection>
                  <ShButtonSet fill>
                    <ShButton onActivate={noop}>Adicionar uma nota</ShButton>
                    <ShButton onActivate={noop}>Apagar as notas</ShButton>
                  </ShButtonSet>
                </ShSection>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Place the buttons of a dialog or form",
          code: `import { ShButton, ShButtonSet } from "@shelveslabs/ui";

<ShButtonSet>
  <ShButton onActivate={cancel}>Cancel</ShButton>
  <ShButton variant="primary" onActivate={save}>
    Save
  </ShButton>
</ShButtonSet>`,
        },
        {
          title: "Share the whole width between the buttons",
          code: `import { ShButton, ShButtonSet } from "@shelveslabs/ui";

<ShButtonSet fill>
  <ShButton onActivate={cancel}>Cancel</ShButton>
  <ShButton variant="primary" onActivate={save}>
    Save
  </ShButton>
</ShButtonSet>`,
        },
      ],
    },
    {
      name: "ShHairline",
      entry: ".",
      summary:
        "The client's line: thin (1 px) or thick (1.5 px), horizontal or vertical, and inset from both ends like the line of a row. `ShRow` and the list use the same line between rows.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Thin, thick and inset",
              render: () => (
                <div className="gallery-stack">
                  <ShHairline />
                  <ShHairline weight="thick" />
                  <ShHairline inset />
                </div>
              ),
            },
            {
              label: "Vertical",
              render: () => (
                <div className="gallery-line" style={{ height: 40 }}>
                  <span>Left</span>
                  <ShHairline vertical />
                  <span>Right</span>
                </div>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Draw a line between two blocks",
          code: `import { ShHairline } from "@shelveslabs/ui";

<ShHairline weight="thick" inset />`,
        },
        {
          title: "Draw a line between side-by-side pieces",
          code: `import { ShHairline } from "@shelveslabs/ui";

<ShHairline vertical />`,
        },
      ],
    },
    {
      name: "ShLaunchButton",
      client: "the client's play, install and update button",
      entry: ".",
      summary:
        "The large button of an app's page: Play in green, Install and Update in the accent, and while busy the share done fills the button (the text, with the percentage, is the caller's). Any other state is a plain button.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Play, install and update", render: () => launchSet() },
            { label: "Focused", focus: ".sh-launch", render: () => launchSet() },
            {
              label: "Busy, 45 %",
              render: () => launch("busy", "Downloading 45 %", { progress: 45 }),
            },
            { label: "Disabled", render: () => launchSet(true) },
          ],
        },
      ],
      examples: [
        {
          title: "Show the play button of an app",
          code: `import { ShLaunchButton } from "@shelveslabs/ui";

<ShLaunchButton state="play" label="Play" onActivate={play} />`,
        },
        {
          title: "Show the progress of an install",
          code: `import { ShLaunchButton } from "@shelveslabs/ui";

<ShLaunchButton state="busy" label="Downloading 45 %" progress={45} onActivate={cancel} />`,
        },
      ],
    },
    {
      name: "ShResultRow",
      client: "the client's search result row",
      entry: ".",
      summary:
        "A result row: art or an icon at the start, the title, a line of detail and a short text at the end. Without an image the title shows over the art. Title and detail take one line each, cut with an ellipsis.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Rest", render: () => resultRow() },
            { label: "Focused", focus: ".sh-result-row", render: () => resultRow() },
            {
              label: "Title that does not fit",
              render: () =>
                resultRow(
                  "Starfall Voyage: the Director's Cut of the Remaster, with every expansion",
                  ART,
                ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "List the results of a search",
          code: `import { ShResultRow } from "@shelveslabs/ui";

<ShResultRow
  title="Starfall Voyage"
  image={art}
  detail="Installed, 22 h played"
  meta="Today"
  onActivate={open}
/>`,
        },
      ],
    },
    {
      name: "ShTextBox",
      entry: ".",
      summary:
        "A multi-line text box with no visible label: the name goes in `label`. Focus fills the box with white, as the text field does.",
      panels: [
        {
          surface: "page",
          states: [
            {
              label: "Empty, with placeholder",
              render: () => (
                <ShTextBox label="Notes" placeholder="Write a note" value="" onChange={noop} />
              ),
            },
            {
              label: "Focused",
              focus: ".sh-textbox",
              render: () => (
                <ShTextBox
                  label="Notes"
                  value="Back up the saves before the update."
                  onChange={noop}
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Ask for several lines of text",
          code: `import { ShTextBox } from "@shelveslabs/ui";

<ShTextBox label="Notes" value={value} onChange={setValue} placeholder="Add a note" />`,
        },
      ],
    },
    {
      name: "ShComboRow",
      client: "the client's button combination row",
      entry: ".",
      summary:
        "A button combination with a label: the parts in the order they are pressed, and the change, clear and default actions, each its own focus stop. Without a combination it shows the `unsetLabel` text.",
      panels: [
        {
          surface: "page",
          states: [
            {
              label: "With a combination",
              render: () => combo([{ button: "STEAM" }, { button: "OK" }]),
            },
            { label: "Without a combination", render: () => combo([]) },
            {
              label: "Focused on an action",
              focus: ".sh-row__action:first-of-type",
              render: () => combo([{ button: "STEAM" }, { button: "OK" }]),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show and change a button combination",
          code: `import { ShComboRow } from "@shelveslabs/ui";

<ShComboRow
  label="Open the panel"
  combo={[{ button: "STEAM" }, { button: "OK" }]}
  comboLabel="Steam and A"
  unsetLabel="Not set"
  actions={[
    { id: "capture", label: "Change", onActivate: capture },
    { id: "clear", label: "Clear", onActivate: clear },
  ]}
/>`,
        },
      ],
    },
    {
      name: "ShTickRow",
      with: ["ShTickBox"],
      entry: ".",
      summary:
        "A row announced as a checkbox, for ticking items of a list; a setting that turns on and off is a toggle row. The box is the library's own: the accent with a white tick when ticked. `ShTickBox` is the drawing alone.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Ticked and empty", render: () => tickRows() },
            { label: "Focused", focus: ".sh-row:first-child", render: () => tickRows() },
            { label: "Disabled", render: () => tickRows({ disabled: true }) },
          ],
        },
      ],
      examples: [
        {
          title: "Pick items of a list",
          code: `import { ShTickRow } from "@shelveslabs/ui";

<ShTickRow label="Favorites" checked={value} onChange={setValue} />`,
        },
        {
          title: "Draw a tick box inside another row",
          code: `import { ShRow, ShTickBox } from "@shelveslabs/ui";

<ShRow label="Favorites" control={<ShTickBox checked={value} />} onActivate={toggle} />`,
        },
      ],
    },
    {
      name: "ShNumberField",
      with: ["ShTimeField"],
      entry: ".",
      summary:
        "A number in the field's box, with unit, minimum and maximum: A starts editing it, when left and right change the value and an arrow shows at each side, and A or B ends it; until then left and right move on as anywhere else. X, a click or a tap puts the caret in to type (the numeric keyboard). `ShTimeField` is a time of day in the same box, moving 15 minutes at a time, in 24 or 12 hours. Disabled, they stay focus stops and do not change.",
      panels: [
        {
          surface: "sidecar",
          states: [
            {
              label: "Number with unit",
              inset: true,
              render: () => (
                <ShNumberField
                  id="price-min"
                  label="Minimum price"
                  value={5}
                  min={0}
                  max={60}
                  step={5}
                  unit="$"
                  onChange={noop}
                />
              ),
            },
            {
              label: "Focused",
              inset: true,
              focus: ".sh-stepped",
              render: () => (
                <ShNumberField
                  id="copies"
                  label="Copies"
                  value={2}
                  min={1}
                  max={9}
                  onChange={noop}
                />
              ),
            },
            {
              label: "Time",
              inset: true,
              render: () => (
                <ShTimeField id="quiet" label="Quiet from" value={22 * 60 + 30} onChange={noop} />
              ),
            },
            {
              label: "Being edited",
              inset: true,
              focus: ".sh-stepped",
              open: ".sh-stepped",
              render: () => (
                <ShTimeField id="start" label="Start" value={21 * 60} onChange={noop} />
              ),
            },
            {
              label: "Disabled",
              inset: true,
              render: () => (
                <ShTimeField
                  id="quiet-off"
                  label="Quiet until"
                  value={7 * 60}
                  twelveHour
                  onChange={noop}
                  disabled
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Edit a number with a unit",
          code: `import { ShNumberField } from "@shelveslabs/ui";

<ShNumberField
  id="refresh"
  label="Refresh every"
  value={value}
  min={5}
  max={60}
  unit="min"
  onChange={setValue}
/>`,
        },
        {
          title: "Edit a time of day",
          code: `import { ShTimeField } from "@shelveslabs/ui";

<ShTimeField id="alarm" label="Alarm" value={minutes} twelveHour onChange={setMinutes} />`,
        },
      ],
    },
  ],
};
