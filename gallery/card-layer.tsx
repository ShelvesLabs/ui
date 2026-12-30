import type { ReactNode } from "react";
import { ShButton, ShValueRow } from "@shelveslabs/ui";
import {
  ShCardArrangement,
  ShCardLayer,
  ShLayerCard,
  ShLayerFlyout,
} from "@shelveslabs/ui/card-layer";
import type { ShCardArrangementProps } from "@shelveslabs/ui/card-layer";
import { useStageSpace } from "./conversations";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

const GAMES = [
  { name: "Starlit Harbor", detail: "You play it most on weekday evenings", fill: "#3b6e8f" },
  { name: "Low Orbit", detail: "Picked up again after a week away", fill: "#7a4f8c" },
  { name: "Paper Lanterns", detail: "Short sessions, often after Low Orbit", fill: "#a0663a" },
  { name: "Tidewater", detail: "Your longest sessions this month", fill: "#3f7d5c" },
  { name: "Ember Trail", detail: "Played on most weekends", fill: "#8c3f3f" },
  { name: "Kite Season", detail: "New this week", fill: "#5a6b8c" },
];

const art = (fill: string) => <span style={{ background: fill }} />;

const cards = (count: number, act = false) =>
  GAMES.slice(0, count).map((game, at) => (
    <ShLayerCard
      key={game.name}
      cardId={game.name}
      title={at === 0 ? "Playing now" : "Recent"}
      name={game.name}
      detail={game.detail}
      media={art(game.fill)}
      onActivate={act ? noop : undefined}
    />
  ));

// The layer needs a space; here it is the sample, which keeps it inside and follows its size.
function LayerStage(p: { children: ReactNode }) {
  const { attach, space } = useStageSpace();
  return (
    <div className="gallery-overlay-stage" inert ref={attach}>
      {space ? (
        <ShCardLayer space={space} label="Suggestions" back={["right"]}>
          {p.children}
        </ShCardLayer>
      ) : null}
    </div>
  );
}

const arranged =
  (p: Omit<ShCardArrangementProps, "children">, count = 4, act = true) =>
  () => (
    <LayerStage>
      <ShCardArrangement {...p}>{cards(count, act)}</ShCardArrangement>
    </LayerStage>
  );

const detail = () => (
  <>
    <ShValueRow label="This week" value="3 h 05 min" />
    <ShValueRow label="On this Deck" value="41 h" />
    <ShButton shape="wide" onActivate={noop}>
      Open statistics
    </ShButton>
  </>
);

const flyout = () => (
  <LayerStage>
    <ShCardArrangement layout="panel" dense header={HEADER}>
      {cards(4, true)}
    </ShCardArrangement>
    <ShLayerFlyout card="Low Orbit" label="Low Orbit" onClose={noop}>
      {detail()}
    </ShLayerFlyout>
  </LayerStage>
);

const HEADER = { name: "Suggestions", text: "Starlit Harbor is open" };

const FIRST = ".sh-layer-card:nth-child(1)";
const SECOND = ".sh-layer-card:nth-child(2)";

export const cardLayer: GalleryFamily = {
  id: "card-layer",
  title: "card layer",
  summary:
    "Cards beside the Quick Access panel, from `@shelveslabs/ui/card-layer`: a layer in the space the plugin gives, set out as a stack, a list, a grid or a full-height panel, the widths following the interface's text size and never passing that space.",
  entries: [
    {
      name: "ShCardLayer",
      with: ["createShLayerEntry"],
      entry: "./card-layer",
      summary:
        "Cards in a space the plugin gives, on either side of the panel and in either window, moved with the space as it changes. It takes no focus as it opens and the pointer goes through it; the way in sends the focus to the first card, and the plugin's back direction from a card on that edge, or B, takes it back. With `dim` it darkens its space behind the cards, as the client darkens a game behind its own panels. Here the space is the sample.",
      panels: [
        {
          surface: "wide",
          states: [
            { label: "Beside the panel", render: arranged({ layout: "stack" }, 3, false) },
            {
              label: "A card with the focus",
              focus: SECOND,
              render: arranged({ layout: "stack" }, 3),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Cards on the left of the Quick Access panel",
          code: `import { ShCardArrangement, ShCardLayer, createShLayerEntry } from "@shelveslabs/ui/card-layer";

const cards = createShLayerEntry();

<ShCardLayer
  space={space}
  label="Suggestions"
  back={["right"]}
  onBack={toPanel}
  entry={cards}
>
  <ShCardArrangement layout="stack">{list}</ShCardArrangement>
</ShCardLayer>;

// In the panel, as the user presses left:
if (cards.enter()) handled();`,
        },
      ],
    },
    {
      name: "ShCardArrangement",
      entry: "./card-layer",
      summary:
        "The cards as a stack on the panel's side, a list or a grid in the middle of the space, or a panel: a column over its whole height, against the Quick Access panel, whose cards scroll under an optional header. With `featured` the first card leads: wider and taller in the stack, taller in the panel, a larger first line in the list, a row of its own above the grid. The widths come from the text size, so they keep their size at any screen scale, and shrink only when the space is narrower. The grid's blocks fit its height as well as its width, with the text under the media or beside it; four cards or more can be dense in the stack, the list and the panel. In a panel, the direction away from the Quick Access panel opens a card's column as A does, and the panel folds to its cards' media while the column is open, as fast as the column moves.",
      panels: [
        {
          surface: "wide",
          states: [
            { label: "Stack, leading card", render: arranged({ layout: "stack", featured: true }) },
            {
              label: "Stack, dense",
              render: arranged({ layout: "stack", featured: true, dense: true }, 6),
            },
            { label: "List", render: arranged({ layout: "list", featured: true }) },
            {
              label: "Panel",
              focus: SECOND,
              render: arranged({ layout: "panel", featured: true, dense: true, header: HEADER }, 6),
            },
            { label: "Grid", render: arranged({ layout: "grid" }, 6) },
            {
              label: "Grid, leading card, text beside",
              render: arranged({ layout: "grid", featured: true, text: "beside" }, 5),
            },
          ],
        },
      ],
      examples: [
        {
          title: "A grid led by the open game",
          code: `import { ShCardArrangement, ShLayerCard } from "@shelveslabs/ui/card-layer";

<ShCardArrangement layout="grid" featured={playing} label="Suggestions">
  {games.map((game) => (
    <ShLayerCard key={game.id} name={game.name} detail={game.why} onActivate={() => open(game.id)} />
  ))}
</ShCardArrangement>;`,
        },
        {
          title: "A panel over the whole height, with a header",
          code: `import { ShCardArrangement } from "@shelveslabs/ui/card-layer";

<ShCardArrangement
  layout="panel"
  featured={playing}
  dense={games.length > 3}
  header={{ name: "Suggestions", text: openGame }}
>
  {list}
</ShCardArrangement>;`,
        },
      ],
    },
    {
      name: "ShLayerFlyout",
      entry: "./card-layer",
      summary:
        "A narrow column that a card of a panel opens beside it, as tall as the panel, or over it where the space leaves less than 12em. The card it came from points at it. The focus goes to its first stop, and B or the direction of the panel closes it and gives the focus back to the card. Up to the first stop brings back into view what sits above it, such as the game's art and name.",
      panels: [
        {
          surface: "wide",
          states: [{ label: "Open from the second card", focus: ".sh-btn", render: flyout }],
        },
      ],
      examples: [
        {
          title: "A game's times beside its card",
          code: `import {
  ShCardArrangement,
  ShCardLayer,
  ShLayerCard,
  ShLayerFlyout,
} from "@shelveslabs/ui/card-layer";

const [open, setOpen] = useState<string | null>(null);

<ShCardLayer space={space} label="Suggestions" back={["right"]} onBack={toPanel}>
  <ShCardArrangement layout="panel">
    {games.map((game) => (
      <ShLayerCard key={game.id} cardId={game.id} name={game.name} onActivate={() => setOpen(game.id)} />
    ))}
  </ShCardArrangement>
  <ShLayerFlyout card={open} label="Times" onClose={() => setOpen(null)}>
    <Times game={open} />
  </ShLayerFlyout>
</ShCardLayer>;`,
        },
      ],
    },
    {
      name: "ShLayerCard",
      entry: "./card-layer",
      summary:
        "A small title, a name and a detail on one line each, which move to show the rest while the card has the focus, and media at the start. With an action it is a focus stop whose options button opens its menu; without one it only shows.",
      panels: [
        {
          surface: "wide",
          states: [
            { label: "Only shows", render: arranged({ layout: "stack" }, 2, false) },
            { label: "Focused", focus: FIRST, render: arranged({ layout: "stack" }, 2) },
          ],
        },
      ],
      examples: [
        {
          title: "A card with a menu",
          code: `import { ShLayerCard } from "@shelveslabs/ui/card-layer";

<ShLayerCard
  title="Recent"
  name="Starlit Harbor"
  detail="You play it most on weekday evenings"
  media={<img src={art} alt="" />}
  onActivate={openDetail}
  menu={[{ id: "hide", label: "Hide", onSelect: hide }]}
  optionsLabel="Options"
/>;`,
        },
      ],
    },
  ],
};
