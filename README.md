# @shelveslabs/ui

Optional visual library for plugins that draw inside the Steam client: design tokens, CSS scoped to
a plugin root, React components that join Steam's gamepad navigation, and the same markup for code
without JSX. A host that loads the plugin lends it
React and the client's components; without one, see [Outside a host](#outside-a-host). Using it
grants no privilege.

The library has no texts of its own: every label comes from the plugin, which keeps its own i18n.
It schedules nothing outside a gesture in progress (a row held or grabbed for reordering), and
undoes that work when the gesture ends; it never imports `react-dom` and never mounts React
roots. State is never shown by color alone, and pointer mode enlarges targets to 44 px. Inside Steam
a stop shows the focus only while it has the gamepad focus, as the client's own do; drawn without
the host's focus target, it shows the keyboard's.

## Install

```sh
pnpm add @shelveslabs/ui   # or: npm install @shelveslabs/ui
```

React 18 or newer is an optional peer dependency, provided by the host.

| Entry | What it is |
|---|---|
| `@shelveslabs/ui/tokens.css`, `@shelveslabs/ui/base.css` | `--sh-*` tokens and `sh-*` classes scoped under `[data-sh-plugin]`; they work without JavaScript |
| `@shelveslabs/ui` | `ShProvider` and the React components: rows, buttons, fields, dropdowns, menus, dialogs, tabs, the side column and its list and detail, pages, tiles, shelves, media cards, feedback with toasts, the notification centre and notice rows, button marks, keys and art |
| `@shelveslabs/ui/pickers` | What one row cannot choose: a color picker, a date picker, each with its row, a range row, a tag picker and a rating, and the help tip of a setting |
| `@shelveslabs/ui/charts` | A metric, a column chart, a bar list and a meter, each value a focus stop that may open what it stands for |
| `@shelveslabs/ui/items` | An item page's status bar, progress rows, feed items, prices and date marks |
| `@shelveslabs/ui/game` | An achievement bar, in the client's look or the library's, a mark of how many play now, from the plugin's own data, and the client's new badge |
| `@shelveslabs/ui/people` | Avatars, person rows, lists and headers, from the plugin's own data |
| `@shelveslabs/ui/conversations` | Conversation lists, messages, the field to write in and the open conversations' tabs, from the plugin's own data |
| `@shelveslabs/ui/qr-code` | A QR code drawn from a text, and its encoder |
| `@shelveslabs/ui/code` | A code block the D-pad scrolls, and a copy button that copies through the function the plugin passes |
| `@shelveslabs/ui/slides` | Slides shown one at a time with the strip of where they are, moved by the D-pad, the bumpers, A and a pointer; the figures they show and the preview of a picture made from one |
| `@shelveslabs/ui/inputs` | A secret field with show and hide, a length of time, a search with suggestions, a file row that asks the host for a file, and a button held to confirm |
| `@shelveslabs/ui/table` | A table of a few columns, each row a focus stop, and the steps through pages with L1 and R1 |
| `@shelveslabs/ui/gallery` | A carousel of items a page at a time with page dots and L1 and R1, and an image viewer that zooms and pans |
| `@shelveslabs/ui/disclosure` | A tree whose branches open with right and close with left, and a text cut to a few lines with a button for the rest |
| `@shelveslabs/ui/overlays` | A side navigation and a search drawn as a layer over a screen, which move the focus themselves where the client's navigation does not reach |
| `@shelveslabs/ui/scrolling-text` | A line cut with an ellipsis that shows the rest while its row or card has the focus |
| `@shelveslabs/ui/card-layer` | Cards in a layer beside the Quick Access panel, in the space the plugin gives: a stack, a list, a grid or a full-height panel with a leading card, the flyout a card opens beside the panel, and the way in and back for the focus |
| `@shelveslabs/ui/ornaments` | Symbols of an SVG text the plugin has read, drawn on a card's corner, along a title and behind a screen's content |
| `@shelveslabs/ui/file-picker` | A file picker drawn from the folders the plugin reads: places, the folder's entries, a name to save under, and the reading state it is given |
| `@shelveslabs/ui/client` | Typed wrappers with the client's own props only (toggle row, slider row, button, text field, group, rich text), each drawing the client's component a host lends and the library's look without it, plus the release notes view, the notes box and their notes reader |
| `@shelveslabs/ui/host-ui` | A port made from several sources of client members, for a plugin that runs without a host; it brings no React |
| `@shelveslabs/ui/host-react`, `@shelveslabs/ui/host-react/jsx-runtime` | Stand-ins for `react` and its JSX runtime in a plugin's bundle, which hand every call to the host's React |
| `@shelveslabs/ui/vanilla` | `h()` and `shKit()`: the components' markup without JSX |
| `@shelveslabs/ui/css-text` | The stylesheets as strings, for code that cannot import `.css` |

## Example

```tsx
import "@shelveslabs/ui/tokens.css";
import "@shelveslabs/ui/base.css";
import { ShCollapsible, ShDeclaredSettings, ShProvider, ShQamHeader, ShToggleRow } from "@shelveslabs/ui";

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

A section drawn inside one of the client's own tabs, not in a panel of the plugin's, takes
`<ShSection title="Playing now" variant="tab" meta="3 of 12">`: a small title with a quiet text
beside it. Give its `ShProvider` `style={{ lineHeight: "inherit" }}` for the tab's line height.

With the host's `FocusTarget` in `host.ui.focus`, every row, button, chip, tab and card joins Steam's
gamepad navigation; without it, they fall back to plain elements reached by Tab. A component of
the client's that throws while it is drawn gives its place to the library's own piece, and the
library tells the host through `host.ui.reportFailure` when the host has it. If the bundler
cannot import CSS, pass `css={libraryCss}` (from `@shelveslabs/ui/css-text`) to `ShProvider`, or
call `ensureStyles(document, libraryCss)` from `@shelveslabs/ui/vanilla` without React. Nested
roots, and the dialogs a root opens on the host's modal stack, hold the same stylesheet in the
document they are drawn in.

## Declared settings

A plugin that lists its settings in its manifest gets them drawn by `ShDeclaredSettings`: sections,
labels and rows for each field type. A field with `shownWhen` is drawn only while another field holds
one of the values it names (or every one of several conditions does), so a setting that means nothing in one mode stays
out of the way. The field's default counts while nothing is stored.

```ts
const settings = {
  sections: [
    {
      id: "sync",
      label: "Sync",
      fields: [
        { id: "mode", type: "select", label: "Mode", default: "auto",
          options: [{ value: "auto", label: "Automatic" }, { value: "manual", label: "Manual" }] },
        { id: "interval", type: "slider", label: "Interval", default: 10, min: 1, max: 60,
          shownWhen: { field: "mode", is: ["auto"] } },
      ],
    },
  ],
};
```

A caller that draws the settings itself uses `useShShownSections(declaration, port)` for the
sections with their visible fields, or `useShHiddenSettings(declaration, port)` for the ids of the
fields to leave out; both redraw when a stored value changes.

A plugin can hold a field disabled for a while through the host's `settings.setFieldState`. Pass
the fields it holds as `disabledFields`, each id with the line that says why
(`disabledFields={{ unit: "No temperature here" }}`), or `disabledReason` to one
`ShDeclaredSetting`: the field keeps its value, takes no change from the user and shows the reason
beside it.

## Looks and corners

`look="own"` on `ShProvider`, or `data-sh-look="own"` on any element, draws the pieces as the
organization's mockups do: the segmented group on a track, a filled primary button, ringed page
rows, bordered fields, warning boxes with a start border, an inset switch knob and spaced section
titles. `client`, the default, brings the client's look back inside it. Every difference is a
token, so a theme changes either look the same way.

The user can choose one look for every plugin in the host's settings. A host that offers the
choice puts it on its `ui` map (`host.ui.look`), and `ShProvider` draws in the forced look whatever
look it is given, nested roots and `data-sh-look` elements inside it included, switching in place
when the user changes it. `useSh().look` is the look that applies, and `useSh().lookForced` says
whether the host forced it. Without React, pass `forcedLook: host.ui.look?.current()` to the
vanilla `root`.

A selected or checked option is told by its fill and its text. Inside a track or a box its
corners follow the track's, less the inset, and a tab or a dropdown box takes the small radius; a
theme that wants pills sets `--sh-seg-opt-radius`, `--sh-tab-radius` or `--sh-pick-radius` to
`var(--sh-radius-pill)`.

In the client look the library's own pieces (boxes, lists, fields, chips, dialogs, cards) round
their corners as little as the client's buttons and rows, 2 px. A host that knows the user's theme
changes the corners sets `--sh-corner` on each plugin's root, and `--sh-radius-xs` to
`--sh-radius-lg` and the card layer's corner follow it; marks of a state, pills, choice cards and
toasts keep their shape. Those corners are declared again on that root, so a theme that changes
one of them sets it on `[data-sh-plugin]`, not on `:root`. The own look keeps its larger corners
unless a theme sets `--sh-corner`.

The client's top bar and footer take `--sh-bar-top` and `--sh-bar-bottom` (40 and 42 px). Pages
leave that room, and dialogs and full lists stay between the two bars. A host that knows a theme
hides the bars sets both to `0px`, and the dialogs then use the whole window.

## A ground and titles of its own

A plugin can dress its screens for an event with a few tokens on its root, and take them off with
them. `--sh-ground` is the color at the top of a panel, a column, a page and a dialog, which turns
into their usual background further down. `--sh-ground-mid` and `--sh-ground-end` make it three
colors from left to right, and `--sh-ground-glow`, with `--sh-ground-glow-top` above it, a light at
the foot. `--sh-title-color` is the color of every title, `--sh-ground-text` that of the small text
written straight on the ground, and `--sh-tag-fill` with `--sh-tag-fill-text` those of a tag drawn
with `filled`. Focus, buttons, switches, tabs, progress and rows never read them.

A dialog on the host's modal stack has a root of its own, so set the tokens in the stylesheet that
every root of the plugin holds:

```tsx
const css = `${libraryCss}
[data-sh-plugin="my-plugin"] { --sh-ground: #2c5f88; --sh-title-color: #f4f8fc; }`;

<ShProvider pluginId="my-plugin" ui={host.ui} surface="qam" css={css}>…</ShProvider>
```

An area the plugin draws in a root with no surface takes the ground with the class `sh-ground`, on
the root or on an element in it; `--sh-ground-foot` there is the color it turns into. A section
drawn with the client's own group keeps the client's title: `own` draws the library's.

## Text that does not fit

A name in a list stays on one line, cut with an ellipsis. Put it in `ShScrollingText`, from
`@shelveslabs/ui/scrolling-text`, and it moves to show the rest while its row or card has the
focus: after a moment at the start, at a steady speed to the end, a moment there, and back. It
stops and goes back to the start when the focus leaves, and stays still under reduced motion. It
goes wherever the library takes a text: a row's label or description, a result row's title, a
media card's title or caption, a reorder list's labels.

```tsx
import { ShScrollingText } from "@shelveslabs/ui/scrolling-text";

<ShRow label={<ShScrollingText>{game.name}</ShScrollingText>} onActivate={open} />
<ShMediaCard title={<ShScrollingText>{game.name}</ShScrollingText>} label={game.name} size="wide" />
```

A media card names itself from a plain-text title, so with this one it takes `label`.

## Fields that left and right change

`ShNumberField`, `ShTimeField` and `ShDurationField` change their value with left and right only
while they are edited. A starts the editing, which the box shows with a ring and an arrow at each
side, and A or B ends it, as does the focus leaving the box. Until then left and right move to the
next piece, so fields side by side are reached as any other row. X, a click or a tap in the box
lets the user type the value, and `typeLabel` names X in the footer.

```tsx
<ShTimeField id="start" label="Start" value={minutes} onChange={setMinutes} typeLabel="Type" />
```

## Sections that stay as the user left them

`ShKeptSection` is a collapsible section that opens as the user last left it. Its state is kept by
id in a memory the plugin makes once, over the place it chooses: its storage on the device, its
settings, or nothing, so it lasts until the plugin stops. The memory reads the place once; a
section opened or closed before that read arrives keeps the user's choice.

```tsx
const sections = createShSectionMemory({
  get: (key) => storage.read(key),
  set: (key, value) => storage.write(key, value),
});

<ShKeptSection id="tools" memory={sections} title="Tools" defaultOpen={false}>
  <ShActionGroup fill actions={tools} />
</ShKeptSection>
```

`ShActionGroup` draws icon buttons in one horizontal group: square by default, sharing the width
as a toolbar with `fill`, smaller at the end of a row with `compact`, round in a page header.

## A column beside the panel

`ShSidecarColumn` draws a column in a space the plugin gives, a box that can move, resize or go, and
follows it. It draws in place, inside the Quick Access panel's page, fixed to the box: in its
window's pixels, or an ancestor's when one holds fixed boxes, as one with a transform or
`contain: layout` does. That is where the client's navigation hears the D-pad and its shortcuts:
drawn through a `portal` into the body of the space's document, the column gets neither, so the
portal is only for a box in another document. Left and right lead out by default; up and down stop
at the column's ends.

```tsx
<ShSidecarColumn space={space} label="Crew" onClose={close} exits={["right"]} onLeave={toPanel}>
  <ShSidecarPanel tabs={tabs} inset>{rows}</ShSidecarPanel>
</ShSidecarColumn>
```

The panel's body is one vertical group. `inset` keeps content that has no side inset of its own,
such as rows made for a Quick Access section, a row's inset from the edges.

A plugin that fills an element of its own gives `elementSpace(element)`: the element's size,
followed as it changes. The element holds the column's fixed box, as one with `contain: layout`
does. One with no height of its own takes the height of what it shows, as a stack of cards has; a
list, a grid or a panel of cards needs a height. Padding above or below, or a least height, counts
as a height of its own.

The card layer of `@shelveslabs/ui/card-layer` is such a column for cards that only show until
the focus is sent to them. Their widths follow the interface's text size and never pass the space.
Their sizes and colours are the `--sh-layer-*` tokens; a plugin whose look changes on an element
below its root sets them on that element.

```tsx
const space = elementSpace(root);

<ShCardLayer space={space} label="Suggestions" back={["right"]} entry={cards}>
  <ShCardArrangement layout="stack">{list}</ShCardArrangement>
</ShCardLayer>
```

The `panel` layout is a column over the space's whole height, against the Quick Access panel: 62 %
of the space, from 19em to 32.5em, or all of a narrower one, and a little less where that lets a
flyout fit beside it. Its cards scroll when they do not fit,
under an optional `header`. A `ShLayerFlyout` after it is a narrow column that a card opens beside
the panel, or over it where less than 12em is left: `card` names the card by its `cardId`, and B or
the direction of the panel asks to close it.

The panel and its flyout work as layers. The direction away from the Quick Access panel on a card
opens its flyout as A does. While the flyout is open the panel folds to its cards' media, and the
flyout moves along with it, in `--sh-layer-fold-motion`; closing the flyout opens the panel again.
`dim` on the layer darkens its space behind the cards, by `--sh-layer-dim`.

## Ornaments

`@shelveslabs/ui/ornaments` draws the plugin's own symbols over its screens. `readShSymbols` takes
an SVG text the plugin has read, a root that holds only `symbol` elements, and answers `null` when
it holds anything else (a script, a style, an image, an address): the pieces then draw nothing, and
the plugin can log it. Each document holds the symbols once, while a piece in it draws them.

```tsx
import { ShOrnament, ShOrnamentLine, readShSymbols } from "@shelveslabs/ui/ornaments";

const symbols = readShSymbols(svgText);

<div style={{ position: "relative" }}>
  <ShMediaCard title="Tidewater" onActivate={open} />
  <ShOrnament symbols={symbols} name="ribbon" corner="top-right" />
</div>
<ShQamHeader title={<ShOrnamentLine symbols={symbols} names={["lamp"]} repeat={3}>Weather</ShOrnamentLine>} />
```

`ShOrnament` is centered on the corner it is given, over what the box shows and under anything with
a `z-index` above 1; the plugin picks a free corner. `ShOrnamentLine` takes the room a title leaves
and draws each symbol whole or not at all. `--sh-ornament-size` is the height on a corner.
`ShScatter` draws up to 60 small symbols behind the content of a positioned box with
`isolation: isolate`, in places the plugin gives or in fixed ones, always still. None of them takes
the focus or the pointer, or moves what is around it.

## Over a whole screen

Where a plugin draws a layer over a screen that the client's navigation does not reach, the pieces
of `@shelveslabs/ui/overlays` move the focus themselves. `ShSideNav` is a column at the screen's
edge: up and down go through its items and wrap at the ends, it opens on the item it is given, and
B, the direction away from its edge or a pointer outside it close it. It tells the plugin which item
has the focus by the client's own gamepad focus, so an item the user rests on can act by itself.
`ShOverlaySearch` is a field with its results under it: it searches on Enter, or by itself a while
after the last change, and up and down go between the field and the results.

```tsx
import { ShOverlaySearch, ShSideNav } from "@shelveslabs/ui/overlays";

<ShSideNav label="Shelves" items={rows} current={here} onPick={go} onClose={close} />
<ShOverlaySearch label="Search" value={text} onChange={setText} searchAfter={2000} minLength={3}
  onSearch={search} results={matches} onPick={open} resultsLabel="Results" onClose={close} />
```

## A mark on a tab

A plugin that draws its own tab in the client's strip puts the icon in a root on the `strip`
surface, which takes the tab's color and font, and names the tab with the mark's label:

```tsx
const title = nameWithMark("My Plugin", mark); // "My Plugin, 3 unread"
const icon = (
  <ShProvider pluginId="my-plugin" surface="strip" css={libraryCss}>
    <ShMarkedIcon icon={<MyIcon />} size="strip" mark={mark} labelInName />
  </ShProvider>
);
```

## A game's own state

`@shelveslabs/ui/game` draws a game's own state from the plugin's data, and reads nothing itself:
the plugin gets the numbers from where it reads the client (such as `@open-gaming-tools/steam`) and
keeps any cache, pace or trend of its own.

```tsx
import { ShAchievementBar, ShLiveCount, ShNewBadge } from "@shelveslabs/ui/game";

<ShAchievementBar
  label="Achievements"
  unlocked={11}
  total={35}
  countText="11 of 35 (31%)"
  marks={nearest} // [{ id, name, image, achieved, progress }]
  native={clientClasses} // the client's class names; without them the library's look
/>;
<ShLiveCount label="Playing now" count={players} trend="up" />;
<ShNewBadge label="New" />;
```

The bar is drawn in the client's look when the plugin passes the client's class names in `native`,
and in the library's own otherwise, as the other pieces lend the client's look first. The new badge
is the client's own, in its size and its highlight, a theme's included.

## Outside a host

Without a host, give the library the client's components that `@open-gaming-tools/steam` finds in
what the client has mounted, with `isShRoot` as its plugin-root rule so the library's own pieces are
never taken for the client's:

```tsx
import { createClientUi } from "@open-gaming-tools/steam";
import { isShRoot } from "@shelveslabs/ui";

const clientUi = createClientUi({ react: React, pluginRoot: isShRoot });
clientUi.read();

<ShProvider pluginId="my-plugin" ui={clientUi.map}>…</ShProvider>
```

The map fills as reads find members. With an empty map, or one missing members, each piece draws
its own form, so the panel works either way.

When the client's components come from more than one place, `composeHostUi` makes one port of them.
The sources go in order, and each member is the one of the first source that has it:

```tsx
import { composeHostUi } from "@shelveslabs/ui/host-ui";

const { port, stop } = composeHostUi([client, spare], {
  members: ["focus.FocusTarget", "controls.ToggleRow", "controls.ActionButton"],
  onFailure: (path, detail) => log.warn(`${path}: ${detail}`),
});

<ShProvider pluginId="my-plugin" ui={port}>…</ShProvider>
```

A source has `current()`, the port it holds now, and `subscribe(listener)` when that can change. A
member is read when a piece first asks for it, and the answer stands until a source tells of a
change. A member that throws while it is drawn is put aside in every source. A source answers the
same component for as long as the piece is the same; one wrapped anew at each call is
mounted again and loses what it held. A composed port can be a source of another one.

`stop()` ends what the port follows, for when the plugin is taken down. `clientLook` goes on the
port as it is; `holdClientLook(look)`, from the same entry, gives a look source whose subscriptions
all end with its own `stop()`, those of a root left on screen too.

## The client's own pieces first

A toggle row, a slider row, a plain text button, a row that only shows a value, the box of a text
field, a dropdown row and a panel's section draw the client's component the host lends for them
(`controls.ToggleRow`, `controls.SliderRow`, `controls.ActionButton`, `controls.LabeledRow`,
`controls.TextInput`, `choice.PickerRow`, `page.ControlGroup`), so the client's theme reaches them.
A piece asks for its own form when it is given something the client's component cannot draw (an
icon, a footer hint, buttons after the row, a value's text on a slider, a colored button, a page
section), and takes it whenever the host lacks the member, holds it at another revision or the
member throws, which the host hears of through `host.ui.reportFailure`. In the client's group the
rows reach over the group's inset as the client's own fields do, so their text lines up with the
fields' and the group's title, in a collapsible section or outside one. A client field put straight
in a section, the client's group or the library's own, takes the rows' inset. A toggle row's
children, the nesting level and a button set work the same around the client's component.

`own` asks for the library's piece in one place, and `look="own"` on a root for all of it:

```tsx
<ShToggleRow own label="Reduce motion" checked={reduced} onChange={setReduced} />
```

A member the host adds after the panel is drawn is used at the piece's next draw, or right away
when the port has `subscribe(listener)` and the host calls the listener after each change. A piece
that has the focus, an open list or a press in progress keeps its form until that ends, and a
section or a row that holds the plugin's own content keeps it until it is mounted again.

The host can also give the client's look once, as `clientLook` on the port (`read()` and
`subscribe(listener)`). Each root then sets the tokens it fills on its own element, the text, font,
corner, buttons, switches, slider fill, new badge and focused rows among them, and follows each
change, so the library's own pieces take the client's theme too. A theme's highlight reaches only
the switch, the slider and the new badge, as in the client; every other piece keeps the client's
own accent. The new badge's corner is its own, `newBadge.radius` in the look and
`--sh-new-badge-corner` as a token: `newBadge` with no radius is a square badge, and a look without
`newBadge` keeps the last corner read, or the root's `--sh-corner` when none was. The root's `style`
still wins over them.

## Dialogs from anywhere

`openShModal(place, (close) => <ShModal … />)` and `openShConfirm(place, props)` open a dialog on the
host's modal stack from code that runs outside a render, such as a menu action or a route: `place`
is a root's context (`useSh()`) or `{ ui: host.ui, pluginId, css: libraryCss }`. Each returns a
handle whose `close()` takes the dialog off the stack, or `null` when the host has no modal stack or
does not open the dialog: an opener that answers `ok: false` or throws counts as none.
A modal or a confirm drawn in place gives focus back to what had it when it opened, if that is
still there and the caller does not move focus as it closes.

`size="expanded"` is for an editor: a share of the space, clear of the client's bars, and the same
box whatever tab is open. The title, the strip, the tabs and the actions stay while the body
scrolls; where the space is low, only the tabs and the actions do. `titleControl` goes at the end of
the title's line, and `aside` beside the body, such as the preview of what it picks. Its shares and
its inset are the `--sh-modal-expanded-*` tokens. The host's dialog frame gets the class
`sh-modal-frame` for it, and one that takes a class lets the modal be wider than the frame's own
dialogs.

## Using the components without bundling React

The components import `react`, and a plugin only receives React from the host when it boots.
Alias `react` to the stand-in when bundling, so the bundle carries no React of its own:

```sh
esbuild src/index.tsx --bundle --format=iife --jsx=automatic \
  --alias:react=@shelveslabs/ui/host-react \
  --alias:react/jsx-runtime=@shelveslabs/ui/host-react/jsx-runtime
```

Then bind the host's React first thing at boot:

```tsx
import { bindHostReact } from "@shelveslabs/ui/host-react";

// `host` is whatever object the loading host passes to the plugin when it boots.
export function boot(host) {
  bindHostReact(host.React, host.jsx);
  return host.qam?.registerPanel({ id: "weather", title: "Weather", content: () => <Panel /> });
}
```

Your own `import { useState } from "react"` and JSX go through the same stand-in. Contexts, `memo`
and `forwardRef` components, classes and constant elements built while the bundle is evaluated are
made on the host's React at their first use. Two limits: an element built that early works as a
child or a prop of a later element, not as a component's whole return value, and a `memo` or
`forwardRef` component built that early must be drawn through JSX, not handed to the host as it is.

Without a host, alias the same way and bind the client's React as soon as the plugin has it.
Each part of a plugin may bind at its own start: a second call with the same React and JSX
runtime keeps what was made on them, while anything else, or `null`, starts over.

When the host passes no React, `bindClientReact(client)` binds the React and ReactDOM the plugin
was given, as `{ react(), dom() }`. `createHostRoot(container)` makes a root of its own, or answers
`undefined` where the ReactDOM given has no `createRoot`; there, draw with
`createPortal(children, container)` from a tree already on screen:

```tsx
import { bindClientReact, createHostRoot, createPortal } from "@shelveslabs/ui/host-react";

// Answers the component to draw inside a tree already on screen when no root of its own is made.
export function mount(client, place) {
  if (!bindClientReact(client)) return null;
  const root = createHostRoot(place);
  if (!root) return () => createPortal(<Panel />, place);
  root.render(<Panel />);
  return null;
}
```

`createHostPlace` does both for a section in an element that comes and goes, such as one inside a
tab of the client's. It answers `drawn`, or `waiting` with the reason: no ReactDOM bound, its
`Carrier` not mounted where the ReactDOM makes no roots, or no element in the document yet:

```tsx
const place = createHostPlace({
  children: <ShProvider pluginId="weather" ui={port} css={libraryCss}><Forecast /></ShProvider>,
  element: () => tab.element(),
  onAnswer: (answer) => log.info(answer.state, answer.reason),
});
place.look(); // the element may have changed
place.close(); // the plugin stops
```

## Theming

Tokens are declared under `:where(:root)` and every rule is scoped under
`:where([data-sh-plugin])`, so neither adds specificity. A theme overrides a token on `:root`, or
on `[data-sh-plugin="<id>"]` for one plugin, and a rule with a component's selector loaded later
wins without `!important`. Text styles come as classes (`sh-text-title`, `sh-text-heading`,
`sh-text-body`, `sh-text-desc`, `sh-text-note`, `sh-truncate`). Under the host's `FocusTarget` the
focused piece carries `sh-focus`, and a group holding the focus `sh-focus-within`; both names stay
the same across versions, so a theme can select them. The optional `--sh-switch-on` token
sets the fill of a switch that is on and falls back to `--sh-accent`; `--sh-switch-off`,
`--sh-switch-knob` and `--sh-switch-knob-on` set its off track and its knob, the client's colors by
default. The optional `--sh-slider-fill` sets a slider's filled part, a gradient included, and
falls back to `--sh-accent`, and `--sh-new-badge-bg` the new badge's fill, with the same fallback.
`--sh-nav-accent` colors the navigation list's focus and current item
with the client's own accent, as its settings navigation does; a look read from the client's
switches leaves it alone.
`--sh-button-bg` and `--sh-button-text` set a button's colors, and `--sh-focus-text`,
`--sh-focus-text-dim` and `--sh-focus-knob-border` a focused row's label, description and switch
knob. The tokens a host's client look fills sit on the root itself, over a rule on
`[data-sh-plugin]`. The soft accent is mixed from `--sh-accent`, so it follows it:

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

The client draws its rows, buttons and text input at one size, so under a compact root the
library draws its own piece in their place, and tells the host once per member through
`host.ui.reportFallback` when the host has it.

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
the [reference](https://shelveslabs.github.io/ui/).
