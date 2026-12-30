import { useId, useState } from "react";
import type { CSSProperties } from "react";
import {
  ShButton,
  ShKeptSection,
  ShPageShell,
  ShProvider,
  ShRow,
  ShSection,
  ShTag,
  ShTextField,
  ShToggleRow,
  createShSectionMemory,
} from "@shelveslabs/ui";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

const memory = createShSectionMemory();

function FocusAtMount() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("Backyard");
  const id = useId();
  return (
    <ShSection>
      {open ? (
        <ShTextField id={id} autoFocus label="Station name" value={name} onChange={setName} />
      ) : (
        <ShButton onActivate={() => setOpen(true)}>Rename the station</ShButton>
      )}
    </ShSection>
  );
}

const keptSection = () => (
  <ShKeptSection id="tools" memory={memory} title="Tools" defaultOpen={false}>
    <ShRow label="Restart the plugin" onActivate={noop} />
  </ShKeptSection>
);

const BLUE = {
  "--sh-ground": "#2c5f88",
  "--sh-ground-text": "#f4f8fc",
  "--sh-title-color": "#f4f8fc",
  "--sh-tag-fill": "#3b6c9a",
  "--sh-tag-fill-text": "#fff",
};
const THREE = {
  "--sh-ground": "#7e1822",
  "--sh-ground-mid": "#4c4f62",
  "--sh-ground-end": "#14234a",
  "--sh-ground-glow": "#5c2a14",
  "--sh-title-color": "#f4f1ea",
};

const grounded = (tokens: Record<string, string>) => () => (
  <ShProvider pluginId="gallery" surface="page" style={tokens as CSSProperties}>
    <ShPageShell title="Event" fixedTop>
      <ShSection title="Rows" variant="page" note="Until Sunday">
        <ShToggleRow label="Event look" checked onChange={noop} />
        <ShRow label="Event picks" control={<ShTag label="Event" filled />} onActivate={noop} />
      </ShSection>
    </ShPageShell>
  </ShProvider>
);

export const utilities: GalleryFamily = {
  id: "utilities",
  title: "utilities",
  summary:
    "What the library exports with no look of its own: the root, the hooks, the helpers and the parts for plugins without React.",
  entries: [
    {
      name: "ShProvider",
      entry: ".",
      summary:
        "The plugin's root: the library's rules apply under it, and the pieces inside read from it the host's port, the plugin id, the surface, the density and the look. Tokens on it dress every piece inside: `--sh-ground` colors the background of a panel, a column, a page and a dialog, `--sh-title-color` the titles, and neither touches focus, buttons, switches, tabs or rows.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "A ground and titles of its own", render: grounded(BLUE) },
            { label: "Three colors, and a light at the foot", render: grounded(THREE) },
          ],
        },
      ],
      examples: [
        {
          title: "A plugin's root",
          code: `<ShProvider pluginId="weather" ui={host.ui} surface="qam">
  <Panel />
</ShProvider>`,
        },
        {
          title: "A ground and titles of its own",
          code: `const css = \`\${libraryCss}
[data-sh-plugin="weather"] { --sh-ground: #2c5f88; --sh-title-color: #f4f8fc; }\`;

<ShProvider pluginId="weather" ui={host.ui} surface="qam" css={css}>
  <Panel />
</ShProvider>`,
        },
      ],
    },
    {
      name: "ShContextBridge",
      entry: ".",
      summary:
        "Hands a root's context on without adding to the DOM, for what the host's dialog stack draws outside the tree.",
      panels: [],
      examples: [
        {
          title: "A dialog that keeps the context",
          code: `const ctx = useSh();
host.dialogs.open(<ShContextBridge value={ctx}><Details /></ShContextBridge>);`,
        },
      ],
    },
    {
      name: "useSh",
      entry: ".",
      summary: "The host's port, the plugin id and the input mode of the closest `ShProvider`.",
      panels: [],
      examples: [
        {
          title: "Read the root",
          code: `const { ui, pluginId } = useSh();`,
        },
      ],
    },
    {
      name: "isShRoot",
      entry: ".",
      summary: "Whether an element is a root the library draws, a provider's or a dialog's.",
      panels: [],
      examples: [
        {
          title: "Skip the library's roots",
          code: `if (isShRoot(element)) return;`,
        },
      ],
    },
    {
      name: "useShIndent",
      entry: ".",
      summary: "The indent level a piece sits at, as `ShIndent` sets it for the rows inside.",
      panels: [],
      examples: [
        {
          title: "Indent a piece of your own",
          code: `const level = useShIndent();
<div style={{ paddingInlineStart: \`\${level * 16}px\` }}>{children}</div>`,
        },
      ],
    },
    {
      name: "useShFocusAtMount",
      entry: ".",
      summary:
        "A ref for a focus stop's `elementRef` that moves the focus to it once, after its first draw, while `ask` holds. A text field's `autoFocus` goes through it.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "The field that opens takes the focus",
              inset: true,
              render: () => <FocusAtMount />,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Focus a stop as it shows",
          code: `const takeFocus = useShFocusAtMount();
<ShFocusable elementRef={takeFocus} onActivate={start}>Start</ShFocusable>`,
        },
      ],
    },
    {
      name: "focusElement",
      entry: ".",
      summary:
        "Puts the focus on an element through the host's focus request, or the element's own focus where the host has none or refuses; answers whether anything took it.",
      panels: [],
      examples: [
        {
          title: "Move the focus",
          code: `const { ui } = useSh();
focusElement(ui, row.current);`,
        },
      ],
    },
    {
      name: "nextTabId",
      entry: ".",
      summary:
        "The id of the next or the previous tab from the active one, wrapping at the ends, for L1 and R1.",
      panels: [],
      examples: [
        {
          title: "Move through tabs with L1 and R1",
          code: `const next = nextTabId(tabs, active, 1);
if (next) setActive(next);`,
        },
      ],
    },
    {
      name: "createShSectionMemory",
      entry: ".",
      summary:
        "Which sections are open, by id, read once from the place the plugin gives (the device, its settings, or nothing for the session) and written on each change. `ShKeptSection` reads it.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Open and close it: the memory keeps the choice", render: keptSection },
          ],
        },
      ],
      examples: [
        {
          title: "Sections kept in the plugin's storage",
          code: `const sections = createShSectionMemory({
  get: (key) => storage.read(key),
  set: (key, value) => storage.write(key, value),
});
<ShKeptSection id="tools" memory={sections} title="Tools">…</ShKeptSection>`,
        },
      ],
    },
    {
      name: "useShHiddenSettings",
      entry: ".",
      summary:
        "The ids of the declared fields whose `shownWhen` does not hold now, for a plugin that draws the fields itself; redraws when that changes.",
      panels: [],
      examples: [
        {
          title: "Hide the fields that do not apply",
          code: `const hidden = useShHiddenSettings(declaration, settings);
fields.filter((field) => !hidden.has(field.id));`,
        },
      ],
    },
    {
      name: "useShShownSections",
      entry: ".",
      summary:
        "The declared sections in the manifest's order, each with only the fields shown now and none left empty, for a plugin that draws the sections itself.",
      panels: [],
      examples: [
        {
          title: "Draw the declared sections yourself",
          code: `const sections = useShShownSections(declaration, settings);
sections.map((section) => <MySection key={section.id} section={section} />);`,
        },
      ],
    },
    {
      name: "useShPointerReorder",
      entry: ".",
      summary:
        "Hold and drag, by touch and mouse, for a list of the plugin's own whose rows carry `data-sh-reorder-row`: a 300 ms hold lifts a row, the drag shows the order, and the release saves once.",
      panels: [],
      examples: [
        {
          title: "Reorder a list of your own",
          code: `const drag = useShPointerReorder({ ids, onReorder: save });
<div onPointerDown={drag.onPointerDown}>{rows}</div>`,
        },
      ],
    },
    {
      name: "filterLogEntries",
      entry: ".",
      summary: "The log entries that pass every given criterion, in the same order.",
      panels: [],
      examples: [
        {
          title: "Filter a log",
          code: `const shown = filterLogEntries(entries, { levels: ["warn", "error"] });`,
        },
      ],
    },
    {
      name: "filterNotifications",
      entry: ".",
      summary: "The notifications of one sender (all without one), in the same order.",
      panels: [],
      examples: [
        {
          title: "One sender's notifications",
          code: `const shown = filterNotifications(notifications, sender?.id);`,
        },
      ],
    },
    {
      name: "choiceLabel",
      entry: ".",
      summary: "The current option's label, or the value as text when it is not in the list.",
      panels: [],
      examples: [
        {
          title: "Name the current choice",
          code: `const label = choiceLabel(options, value);`,
        },
      ],
    },
    {
      name: "snapToStep",
      entry: ".",
      summary:
        "Holds a value between the minimum and the maximum and rounds it to the grid of values that starts at the minimum.",
      panels: [],
      examples: [
        {
          title: "Snap a value",
          code: `const value = snapToStep(raw, 0, 100, 5);`,
        },
      ],
    },
    {
      name: "nameWithMark",
      entry: ".",
      summary: 'A control\'s name with the label of the mark on its icon: "Weather, 3 unread".',
      panels: [],
      examples: [
        {
          title: "Name a marked control",
          code: `<ShCircleButton label={nameWithMark("Weather", mark)} … />`,
        },
      ],
    },
    {
      name: "pickLocalizedText",
      entry: ".",
      summary:
        "The plugin's text for a language: the exact tag, else the first of the same language, else `en-US`, else the first English one, else the first.",
      panels: [],
      examples: [
        {
          title: "Pick the plugin's text for a language",
          code: `const title = pickLocalizedText(manifest.title, locale);`,
        },
      ],
    },
    {
      name: "readDuration",
      entry: "./inputs",
      summary:
        'Seconds from a length of time written as `ShDurationField` writes it ("90" is 90 minutes, "1:30" an hour and a half); undefined for anything else.',
      panels: [],
      examples: [
        {
          title: "Read a typed length of time",
          code: `const seconds = readDuration(text);`,
        },
      ],
    },
    {
      name: "encodeQr",
      entry: "./qr-code",
      summary:
        "The modules of the smallest symbol, version 1 to 10, that holds the text as UTF-8; undefined when the text is too long. `ShQrCode` draws them.",
      panels: [],
      examples: [
        {
          title: "Encode a QR code",
          code: `const modules = encodeQr("https://example.org/add");`,
        },
      ],
    },
    {
      name: "openShModal",
      entry: ".",
      summary:
        "Shows a modal through the host's dialog stack from anywhere, with a root's context or the host's port and the plugin id; null when the host has no stack.",
      panels: [],
      examples: [
        {
          title: "Open a modal from anywhere",
          code: `openShModal(ctx, (close) => <ShModal title="About" onCancel={close}>…</ShModal>);`,
        },
      ],
    },
    {
      name: "openShConfirm",
      entry: ".",
      summary: "Shows a `ShConfirm` the same way.",
      panels: [],
      examples: [
        {
          title: "Ask before deleting",
          code: `openShConfirm(ctx, { title: "Delete shelf?", confirmLabel: "Delete", onConfirm: remove });`,
        },
      ],
    },
    {
      name: "openInHostModal",
      entry: ".",
      summary:
        "Shows an element through the host's dialog stack keeping the library's context; the library's markup gets a root with its scope.",
      panels: [],
      examples: [
        {
          title: "Show an element on the host's stack",
          code: `openInHostModal(useSh(), <Details />, false);`,
        },
      ],
    },
    {
      name: "composeHostUi",
      entry: "./host-ui",
      summary:
        "Makes a port from sources in order, for a plugin that runs without a host: each member is the one of the first source that has it, read only when a piece asks for it.",
      panels: [],
      examples: [
        {
          title: "Two sources for one port",
          code: `const { port, stop } = composeHostUi([client, spare], {
  members: ["focus.FocusTarget", "controls.ToggleRow"],
  onFailure: (path, detail) => log.warn(\`\${path}: \${detail}\`),
});
<ShProvider pluginId="weather" ui={port}><Panel /></ShProvider>`,
        },
      ],
    },
    {
      name: "holdClientLook",
      entry: "./host-ui",
      summary:
        "A client look source over another whose subscriptions all end with one call, those of a root left on screen too, for a plugin that is taken down while its roots may still be up.",
      panels: [],
      examples: [
        {
          title: "Follow the look until the plugin stops",
          code: `const look = holdClientLook(clientLook);
const { port, stop } = composeHostUi(sources, { members, clientLook: look.source });
onUnload(() => {
  stop();
  look.stop();
});`,
        },
      ],
    },
    {
      name: "bindHostReact",
      entry: "./host-react",
      summary:
        "Binds the React the host gives the plugin, and its JSX runtime when there is one; called first at boot. The other imports of `./host-react` hand every call to that React.",
      panels: [],
      examples: [
        {
          title: "Bind the host's React",
          code: `bindHostReact(host.React, host.jsx);`,
        },
      ],
    },
    {
      name: "bindHostReactDom",
      entry: "./host-react",
      summary: "Binds the ReactDOM of the React bound before; `null` takes it away.",
      panels: [],
      examples: [
        {
          title: "Bind the host's ReactDOM",
          code: `bindHostReactDom(host.ReactDOM);`,
        },
      ],
    },
    {
      name: "bindClientReact",
      entry: "./host-react",
      summary:
        "Binds the client page's React and ReactDOM, for a plugin whose host passes no React; answers false, and changes nothing, when the page lacks either.",
      panels: [],
      examples: [
        {
          title: "Bind the client's React",
          code: `if (host?.React) bindHostReact(host.React, host.jsx);
else bindClientReact(clientReact);`,
        },
      ],
    },
    {
      name: "createHostRoot",
      entry: "./host-react",
      summary:
        "A root of its own in a container, or undefined where the ReactDOM given has no `createRoot`: there, mount with `createPortal` inside a tree already on screen.",
      panels: [],
      examples: [
        {
          title: "A root of its own",
          code: `const root = createHostRoot(container);
root?.render(<Panel />);`,
        },
      ],
    },
    {
      name: "createHostPlace",
      entry: "./host-react",
      summary:
        "Draws a section in an element that comes and goes, in a root of its own or by portal from its `Carrier`, and says whether it is drawn or what it waits for.",
      panels: [],
      examples: [
        {
          title: "A section inside a tab of the client's",
          code: `const place = createHostPlace({ children: <Section />, element: () => tab.element() });
place.look();`,
        },
      ],
    },
    {
      name: "createH",
      entry: "./vanilla",
      summary:
        "An `h(tag, props, ...children)` that builds DOM nodes in the given document; styles are CSS text.",
      panels: [],
      examples: [
        {
          title: "Build DOM in another document",
          code: `const h = createH(panelDocument);
container.append(h("div", { className: "sh-row" }, "Ready"));`,
        },
      ],
    },
    {
      name: "h",
      entry: "./vanilla",
      summary: "`h()` bound to the global document.",
      panels: [],
      examples: [
        {
          title: "Build DOM",
          code: `document.body.append(h("p", null, "Ready"));`,
        },
      ],
    },
    {
      name: "shKit",
      entry: "./vanilla",
      summary:
        "The pieces' markup without JSX: `shKit(React.createElement)` gives React elements and `shKit(h)` DOM nodes, with the same classes and attributes.",
      panels: [],
      examples: [
        {
          title: "The markup without JSX",
          code: `const kit = shKit(h);
container.append(kit.row({ label: "Ready" }));`,
        },
      ],
    },
    {
      name: "ensureStyles",
      entry: "./vanilla",
      summary:
        "Puts CSS in a document once per id and text and answers the element; also exported from the main entry. The Quick Access panel and the main window are separate documents.",
      panels: [],
      examples: [
        {
          title: "Add the stylesheets",
          code: `ensureStyles(document, libraryCss);`,
        },
      ],
    },
    {
      name: "cx",
      entry: ".",
      summary: "Joins the class names that hold.",
      panels: [],
      examples: [
        {
          title: "Join class names",
          code: `<div className={cx("sh-row", active && "mine")} />`,
        },
      ],
    },
    {
      name: "libraryCss",
      entry: "./css-text",
      summary: "`tokens.css` and `base.css` together, minified: the pair every consumer needs.",
      panels: [],
      examples: [
        {
          title: "Both stylesheets",
          code: `ensureStyles(document, libraryCss);`,
        },
      ],
    },
    {
      name: "tokensCss",
      entry: "./css-text",
      summary: "The design tokens (`tokens.css`), minified.",
      panels: [],
      examples: [
        {
          title: "Only the tokens",
          code: `ensureStyles(document, tokensCss, "my-tokens");`,
        },
      ],
    },
    {
      name: "baseCss",
      entry: "./css-text",
      summary: "The pieces' classes under the library's scope (`base.css`), minified.",
      panels: [],
      examples: [
        {
          title: "Only the pieces' classes",
          code: `ensureStyles(document, baseCss, "my-base");`,
        },
      ],
    },
  ],
};
