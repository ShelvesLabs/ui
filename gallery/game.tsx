import { ShAchievementBar, ShLiveCount, ShNewBadge } from "@shelveslabs/ui/game";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

// A sample icon drawn in place: a square in the achievement's hue.
const icon = (hue: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><rect width="8" height="8" fill="${hue}"/></svg>`,
  )}`;

const marks = [
  { id: "a", name: "First flight", image: icon("#a5643a"), achieved: true },
  { id: "b", name: "Tidewater", image: icon("#3a6ea5"), achieved: true },
  { id: "c", name: "Collector", image: icon("#6a3aa5"), achieved: false, progress: 0.6 },
  { id: "d", name: "Secret", achieved: false },
];

const bars = () => (
  <>
    <ShAchievementBar
      label="Achievements"
      unlocked={11}
      total={35}
      countText="11 of 35 (31%)"
      marks={marks}
      onActivate={noop}
    />
    <ShAchievementBar label="Achievements" unlocked={35} total={35} />
  </>
);

const strip = () => (
  <ShAchievementBar
    label="Achievements"
    unlocked={11}
    total={35}
    countText="11 of 35"
    layout="strip"
    marks={[
      ...marks.slice(0, 3),
      { id: "e", name: "Hidden achievement", achieved: false, hidden: true },
    ]}
  />
);

const counts = () => (
  <>
    <ShLiveCount label="Playing now" count={4512} trend="up" locale="en" />{" "}
    <ShLiveCount label="Playing now" count={87} trend="steady" locale="en" />{" "}
    <ShLiveCount label="Playing now" count={1250000} locale="en" />
  </>
);

const badge = () => <ShNewBadge label="New" />;

export const game: GalleryFamily = {
  id: "game",
  title: "game",
  summary:
    "A game's own state, from `@shelveslabs/ui/game`: how far the user is in its achievements, how many play it now and whether it is new in the library. The data comes from the plugin; the pieces read nothing themselves.",
  entries: [
    {
      name: "ShAchievementBar",
      entry: "./game",
      client: "The achievements bar of the client's game page",
      summary:
        "A title with the count, a bar and a row of achievement icons the caller picks, the locked ones dimmed with their own progress under them. With the client's class names in `native` it is drawn in the client's look; without them, in the library's. With `onActivate` it is one focus stop.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Rest", render: bars },
            { label: "Focused", focus: ".sh-achievement-bar", render: bars },
            { label: "Strip, with a hidden one", render: strip },
          ],
        },
      ],
      examples: [
        {
          title: "Show the achievements under a card",
          code: `import { ShAchievementBar } from "@shelveslabs/ui/game";

<ShAchievementBar
  label="Achievements"
  unlocked={11}
  total={35}
  countText="11 of 35 (31%)"
  marks={nearest}
  native={clientClasses}
  onActivate={openAchievements}
/>;`,
        },
        {
          title: "Glue a strip under the current game's card",
          code: `import { ShLayerCard } from "@shelveslabs/ui/card-layer";
import { ShAchievementBar } from "@shelveslabs/ui/game";

<ShLayerCard
  title="Current session"
  name={game.name}
  onActivate={openGame}
  attached={
    <ShAchievementBar label="Achievements" unlocked={11} total={35} marks={nearest} layout="strip" />
  }
/>;`,
        },
      ],
    },
    {
      name: "ShLiveCount",
      entry: "./game",
      summary:
        "A live dot, how many play now in a short form and, when the caller works it out, an arrow for where the number goes. Not a focus stop. Nothing is drawn without a count.",
      panels: [{ surface: "inline", states: [{ label: "Rest", render: counts }] }],
      examples: [
        {
          title: "Show how many play now",
          code: `import { ShLiveCount } from "@shelveslabs/ui/game";

<ShLiveCount label="Playing now" count={players} trend={trend} />;`,
        },
      ],
    },
    {
      name: "ShNewBadge",
      entry: "./game",
      client: "The new badge over a game's art in the client's recent games",
      summary:
        "The word the caller gives, in capitals, in a small capsule of the client's highlight, a theme's included. Not a focus stop.",
      panels: [{ surface: "inline", states: [{ label: "Rest", render: badge }] }],
      examples: [
        {
          title: "Mark a game new in the library",
          code: `import { ShNewBadge } from "@shelveslabs/ui/game";

<ShNewBadge label={t("new")} />;`,
        },
      ],
    },
  ],
};
