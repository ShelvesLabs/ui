import { ShMediaCard, ShQamHeader, ShShelf, ShTag } from "@shelveslabs/ui";
import { ShOrnament, ShOrnamentLine, ShScatter, readShSymbols } from "@shelveslabs/ui/ornaments";
import type { ShOrnamentCorner } from "@shelveslabs/ui/ornaments";
import type { GalleryFamily } from "./types";

const DRAWINGS = `<svg xmlns="http://www.w3.org/2000/svg">
  <symbol id="ribbon" viewBox="0 0 24 24">
    <path d="M12 12 3 5v14zM12 12l9-7v14z" fill="#c8455a"/><circle cx="12" cy="12" r="3.5" fill="#f2c14e"/>
  </symbol>
  <symbol id="lamp" viewBox="0 0 16 24">
    <path d="M8 0v6" stroke="#8b929a"/><rect x="3" y="6" width="10" height="13" rx="4" fill="#e8743b"/><path d="M8 19v4" stroke="#f2c14e" stroke-width="2"/>
  </symbol>
</svg>`;

const symbols = readShSymbols(DRAWINGS);

const onCard = (corner: ShOrnamentCorner) => (
  <div key={corner} style={{ position: "relative", width: 100, margin: 20 }}>
    <ShMediaCard title={corner} />
    <ShOrnament symbols={symbols} name="ribbon" corner={corner} />
  </div>
);

const corners = () => (
  <div className="gallery-line">
    {(["top-left", "top-right", "bottom-left", "bottom-right"] as const).map(onCard)}
  </div>
);

const title = (text: string, repeat: number) => () => (
  <ShQamHeader
    title={
      <ShOrnamentLine symbols={symbols} names={["lamp"]} repeat={repeat}>
        {text}
      </ShOrnamentLine>
    }
  />
);

const line = () => (
  <div className="gallery-line" style={{ flexWrap: "nowrap" }}>
    <strong>Event picks</strong>
    <ShTag label="Event" />
    <ShOrnamentLine symbols={symbols} names={["lamp", "ribbon"]} repeat={4} />
    <span>See you there</span>
  </div>
);

const behind = (count: number) => () => (
  <div style={{ position: "relative", isolation: "isolate", padding: 16 }}>
    <ShScatter symbols={symbols} names={["ribbon", "lamp"]} count={count} />
    <ShShelf label="Event picks">
      {["Tidewater", "Low Orbit", "Ember Trail"].map((title) => (
        <ShMediaCard key={title} title={title} />
      ))}
    </ShShelf>
  </div>
);

export const ornaments: GalleryFamily = {
  id: "ornaments",
  title: "ornaments",
  summary:
    "Drawings of the plugin's own over its screens, from `@shelveslabs/ui/ornaments`: on a corner of a card, along a title and behind the content. They take no focus and no pointer, have no name for assistive technology and move nothing.",
  entries: [
    {
      name: "ShOrnament",
      with: ["readShSymbols"],
      entry: "./ornaments",
      summary:
        "A symbol centered on a corner of the positioned box around it, at most a quarter of it over the art. The symbols come from an SVG text the plugin has read; `readShSymbols` answers null for a text that holds anything but symbols, and nothing is drawn. `--sh-ornament-size` is its height.",
      panels: [{ surface: "page", states: [{ label: "The four corners", render: corners }] }],
      examples: [
        {
          title: "Put a drawing on a card's corner",
          code: `import { ShMediaCard } from "@shelveslabs/ui";
import { ShOrnament, readShSymbols } from "@shelveslabs/ui/ornaments";

const symbols = readShSymbols(svgText);

<div style={{ position: "relative" }}>
  <ShMediaCard title="Tidewater" onActivate={open} />
  <ShOrnament symbols={symbols} name="ribbon" corner="top-right" />
</div>;`,
        },
      ],
    },
    {
      name: "ShOrnamentLine",
      entry: "./ornaments",
      summary:
        "Symbols in the room a line's text leaves, each drawn whole or not at all: around a title's text, or as an item of a line after its text. `repeat` draws the names again as far as there is room.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "In a panel's title", render: title("Weather", 3) },
            { label: "With less room", render: title("Weather in the city", 3) },
            { label: "With no room", render: title("Weather in the whole region", 3) },
          ],
        },
        { surface: "page", states: [{ label: "Along a line", render: line }] },
      ],
      examples: [
        {
          title: "Dress a panel's title",
          code: `import { ShQamHeader } from "@shelveslabs/ui";
import { ShOrnamentLine } from "@shelveslabs/ui/ornaments";

<ShQamHeader
  title={
    <ShOrnamentLine symbols={symbols} names={["lamp"]} repeat={3}>
      Weather
    </ShOrnamentLine>
  }
/>;`,
        },
      ],
    },
    {
      name: "ShScatter",
      entry: "./ornaments",
      summary:
        "Up to 60 small symbols behind the content of a box, always still and always in the same places: fixed ones, or those the plugin gives in `places`. `--sh-scatter-top` keeps them to the foot of the box.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "A few behind a shelf", render: behind(24) },
            { label: "As many as it draws", render: behind(60) },
          ],
        },
      ],
      examples: [
        {
          title: "Put shapes behind a screen's content",
          code: `import { ShScatter } from "@shelveslabs/ui/ornaments";

<div style={{ position: "relative", isolation: "isolate" }}>
  <ShScatter symbols={symbols} names={["leaf"]} count={30} />
  <Shelves />
</div>;`,
        },
      ],
    },
  ],
};
