# @shelveshub/ui

Optional visual library for ShelvesHub and the plugins that follow the ShelvesHub Plugin Spec
(SHPS): design tokens, CSS scoped to a plugin root, React components that join Steam's gamepad
navigation through the host, and the same markup for code without JSX. Using it grants no
privilege.

The library has no texts of its own: every label comes from the plugin, which keeps its own i18n.
It schedules nothing outside a gesture in progress (a row held or grabbed for reordering), and
undoes that work when the gesture ends; it never imports `react-dom` and never mounts React
roots. State is never shown by color alone, focus shows even when Steam adds no `.gpfocus`, and
pointer mode enlarges targets to 44 px.

## Install

```sh
npm install @shelveshub/ui   # or: pnpm add @shelveshub/ui
```

React 18 or newer is an optional peer dependency, provided by the host.

| Entry | What it is |
|---|---|
| `@shelveshub/ui/tokens.css`, `@shelveshub/ui/base.css` | `--sh-*` tokens and `sh-*` classes scoped under `[data-sh-plugin]`; they work without JavaScript |
| `@shelveshub/ui` | `ShProvider` and the React components: rows, buttons, fields, pickers, menus, dialogs, tabs, pages, tiles, shelves, feedback, button marks, keys and art |
| `@shelveshub/ui/charts` | A metric, a column chart, a bar list and a meter, each value a focus stop |
| `@shelveshub/ui/hub` | The hub's own screens: plugin and hub rows, catalog cards, side panel, toasts, notification center |
| `@shelveshub/ui/client` | Typed wrappers over the client's own components a host lends (toggle row, slider row, button, text field, group, rich text), each falling back to the library's look, plus the release notes view, the notes box and their notes reader |
| `@shelveshub/ui/host-react`, `@shelveshub/ui/host-react/jsx-runtime` | Stand-ins for `react` and its JSX runtime in a plugin's bundle, which hand every call to the host's React |
| `@shelveshub/ui/vanilla` | `h()` and `shKit()`: the components' markup without JSX |
| `@shelveshub/ui/css-text` | The stylesheets as strings, for code that cannot import `.css` |

## Example

```tsx
import "@shelveshub/ui/tokens.css";
import "@shelveshub/ui/base.css";
import { ShCollapsible, ShDeclaredSettings, ShProvider, ShQamHeader, ShToggleRow } from "@shelveshub/ui";

export function Panel({ host, manifest, settings, set }) {
  return (
    <ShProvider pluginId="my-plugin" ui={host.ui} surface="qam">
      <ShQamHeader title="My Plugin" />
      <ShCollapsible title="Behavior" count={1}>
        <ShToggleRow label="Enable" checked={settings.on} onChange={(v) => set("on", v)} />
      </ShCollapsible>
      <ShDeclaredSettings declaration={manifest.settings} port={host.settings} locale={host.locale?.current()} />
    </ShProvider>
  );
}
```

With the host's `FocusTarget` in `host.ui.focus`, every row, button, chip, tab and card joins Steam's
gamepad navigation; without it, they fall back to plain elements reached by Tab. A component of
the client's that throws while it is drawn gives its place to the library's own piece, and the
library tells the host through `host.ui.reportFailure` when the host has it. If the bundler
cannot import CSS, pass `css={libraryCss}` (from `@shelveshub/ui/css-text`) to `ShProvider`, or
call `ensureStyles(document, libraryCss)` from `@shelveshub/ui/vanilla` without React.

## Using the components without bundling React

The components import `react`, and a plugin only receives React from the host when it boots.
Alias `react` to the stand-in when bundling, so the bundle carries no React of its own:

```sh
esbuild src/index.tsx --bundle --format=iife --jsx=automatic \
  --alias:react=@shelveshub/ui/host-react \
  --alias:react/jsx-runtime=@shelveshub/ui/host-react/jsx-runtime
```

Then bind the host's React first thing at boot:

```tsx
import { bootPlugin } from "@shelveshub/host";
import { bindHostReact } from "@shelveshub/ui/host-react";

bootPlugin("org.example.weather", (host) => {
  bindHostReact(host.React, host.jsx);
  return host.qam?.registerPanel({ id: "weather", title: "Weather", content: () => <Panel /> });
});
```

Your own `import { useState } from "react"` and JSX go through the same stand-in. Contexts, `memo`
and `forwardRef` components, classes and constant elements built while the bundle is evaluated are
made on the host's React at their first use. Two limits: an element built that early works as a
child or a prop of a later element, not as a component's whole return value, and a `memo` or
`forwardRef` component built that early must be drawn through JSX, not handed to the host as it is.

## Theming

Tokens are declared under `:where(:root)` and every rule is scoped under
`:where([data-sh-plugin])`, so neither adds specificity. A theme overrides a token on `:root`, or
on `[data-sh-plugin="<id>"]` for one plugin, and a rule with a component's selector loaded later
wins without `!important`. Text styles come as classes (`sh-text-title`, `sh-text-heading`,
`sh-text-body`, `sh-text-desc`, `sh-text-note`, `sh-truncate`). The optional `--sh-switch-on` token
sets the fill of a switch that is on and falls back to `--sh-accent`:

```css
:where([data-sh-plugin="my-plugin"]) {
  --sh-accent: #8f6bff;
  --sh-switch-on: linear-gradient(90deg, #8f6bff, #2fd3c5);
}
```

## Density

Sizes come in two densities: `native`, at the client's own sizes, and `compact`, on the client's
smaller scale: 36 px controls, 36 px rows (48 on pages), type from 11 px up, every size a whole
pixel. A `data-sh-density="compact"` attribute on any element, or
`density="compact"` on `ShProvider`, swaps the size tokens of everything inside it. A host that
offers `ui.density` sets it on what it draws around a plugin, so a plugin root inside follows the
host's choice; a plugin that draws outside the library reads the same choice from
`host.density`. The size tokens are declared again under `[data-sh-density]`, so a theme sets them
on `[data-sh-density="compact"]` to change compact.

## Development

```sh
pnpm install
pnpm run check   # format, typecheck, React Compiler lint, tests
pnpm run build   # dist/: ESM, CJS and type declarations
```

## License

MIT. The built-in icon paths are derived from [Lucide](https://lucide.dev) (ISC, with portions
from Feather, MIT) and [Tabler Icons](https://tabler.io/icons) (MIT); `THIRD_PARTY_NOTICES` gives
the origin of each icon and the license texts. Every built JS file starts with a `/*! … */` comment
that points to that file, so a bundle that embeds the library must ship the notices too.

More in the JSDoc of each export, the headers of `css/tokens.css` and `css/base.css`, and
[UI and settings](https://shelveslabs.github.io/developers/new-plugin/ui-and-settings/) on the
organization's site.
