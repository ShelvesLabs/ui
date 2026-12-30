import { ShQrCode } from "@shelveslabs/ui/qr-code";
import {
  ShArtBox,
  ShButtonMark,
  ShIcon,
  ShIconFrame,
  ShIconTile,
  ShKeyCombo,
  ShMarkedIcon,
  ShMediaCard,
  ShProvider,
  ShShelf,
  ShTag,
  ShTileGrid,
} from "@shelveslabs/ui";
import type { ShIconName } from "@shelveslabs/ui";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

const ICONS: ShIconName[] = [
  "back",
  "chevron",
  "close",
  "eye",
  "eye-off",
  "search",
  "plus",
  "arrow-up",
  "arrow-down",
  "copy",
  "refresh",
  "trash",
  "more",
  "logs",
  "bell",
  "sliders",
  "download",
  "notes",
  "link",
];

const iconSet = () => (
  <div className="gallery-icons">
    {ICONS.map((name) => (
      <span key={name} className="gallery-icons__item">
        <ShIcon name={name} />
        <span className="gallery-icons__name">{name}</span>
      </span>
    ))}
  </div>
);

const art = (ratio: "portrait" | "square" | "landscape", width: number) => (
  <ShArtBox
    ratio={ratio}
    width={width}
    title="Starfall Voyage"
    caption="Played today"
    badges={<ShTag label="New" tone="info" />}
    onActivate={noop}
    label="Starfall Voyage"
  />
);

const GAMES = ["Starfall Voyage", "Tidewater", "Low Orbit", "Kettle Moss"];
const [, ...LATER] = GAMES;
const HUES = ["#3a6ea5", "#2e7d5b", "#7a4fa0", "#a5643a"];

// Sample art drawn in place: a gradient in each game's hue.
const cover = (at: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 3"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="${HUES[at % 4]}"/><stop offset="1" stop-color="#11161d"/></linearGradient></defs><rect width="2" height="3" fill="url(#g)"/></svg>`,
  )}`;

const shelf = (height?: number) => (
  <ShShelf label="Recent" itemHeight={height}>
    <ShMediaCard
      title="Starfall Voyage"
      art={cover(0)}
      size="featured"
      caption="Played today"
      onActivate={noop}
    />
    {LATER.map((game, at) => (
      <ShMediaCard
        key={game}
        title={game}
        art={cover(at + 1)}
        caption="Yesterday"
        onActivate={noop}
      />
    ))}
  </ShShelf>
);

const gallery = () => (
  <ShTileGrid minWidth={150}>
    <ShMediaCard title="Starfall Voyage" art={cover(0)} size="featured" onActivate={noop} />
    {LATER.map((game, at) => (
      <ShMediaCard key={game} title={game} art={cover(at + 1)} size="square" onActivate={noop} />
    ))}
  </ShTileGrid>
);

const wideCard = () => (
  <ShMediaCard
    title="Clock Corner"
    size="wide"
    art={cover(1)}
    width={260}
    badges={<ShTag label="Installed" tone="ok" />}
    icon={<ShIconTile icon={<ShIcon name="bell" />} background="#2f6fd6" size="md" />}
    description="A small clock in the corner of every game."
    tags={<ShTag label="tool" />}
    onActivate={noop}
  />
);

const catalog = () => (
  <ShTileGrid minWidth={240} label="Catalog">
    <ShMediaCard
      title="Clock Overlay"
      size="wide"
      fill="linear-gradient(135deg, #3a2a6e, #151b29)"
      icon={<ShIconTile icon={<ShIcon name="bell" />} background="#7a4fd1" size="md" />}
      badges={<ShTag label="Installed" tone="ok" />}
      description="A clock over every game"
      tags={<ShTag label="tool" />}
      onActivate={noop}
    />
    <ShMediaCard
      title="Weather Station"
      size="wide"
      fill="linear-gradient(135deg, #1c3b6b, #12233f)"
      icon={<ShIconTile icon={<ShIcon name="sliders" />} background="#2f6fd6" size="md" />}
      description="The forecast in the Quick Access menu"
      tags={<ShTag label="widget" />}
      onActivate={noop}
    />
  </ShTileGrid>
);

const marks = () => (
  <div className="gallery-line">
    <ShButtonMark button="OK" label="A" />
    <ShButtonMark button="CANCEL" label="B" />
    <ShButtonMark button="SECONDARY" label="X" />
    <ShButtonMark button="OPTIONS" label="Y" />
    <ShButtonMark button="BUMPER_LEFT" label="L1" />
    <ShButtonMark button="TRIGGER_RIGHT" label="R2" />
    <ShButtonMark button="DIR_UP" label="Up" />
    <ShButtonMark button="SELECT" label="Select" />
    <ShButtonMark button="STEAM" label="Steam" />
    <ShButtonMark button="L3" label="L3" />
    <ShButtonMark button="R4" label="R4" />
    <ShButtonMark button="L5" label="L5" />
  </div>
);

const combos = () => (
  <div className="gallery-stack">
    <ShKeyCombo keys={[{ button: "STEAM" }, { button: "OK" }]} label="Steam and A" />
    <ShKeyCombo
      keys={[{ key: "Ctrl" }, { key: "Shift" }, { key: "K" }]}
      label="Ctrl, Shift and K"
    />
    <ShKeyCombo keys={[{ button: "R4", twice: true }]} label="R4 twice" />
  </div>
);

export const media: GalleryFamily = {
  id: "media",
  title: "media",
  summary:
    "Icons, item art and the controller's buttons. The client's art is not the library's: it has its own icon set and its own drawings.",
  entries: [
    {
      name: "ShIcon",
      entry: ".",
      summary:
        "The built-in outline icons, sized by `--sh-icon` and hidden from assistive technology; any other icon goes in as a node. The drawings come from Lucide and Tabler, with the origin of each in the library's `THIRD_PARTY_NOTICES`.",
      panels: [{ surface: "qam", states: [{ label: "Icon set", inset: true, render: iconSet }] }],
      examples: [
        {
          title: "Show an icon",
          code: `import { ShIcon } from "@shelveslabs/ui";

<ShIcon name="download" />;`,
        },
      ],
    },
    {
      name: "ShIconFrame",
      entry: ".",
      summary:
        "The built-in icons' frame for a drawing of the plugin's own: a 24 × 24 box stroked in the text's color, at the same size and hidden from assistive technology.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "A drawing of the plugin's",
              inset: true,
              render: () => (
                <ShIconFrame>
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 10h18" />
                </ShIconFrame>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Draw an icon of the plugin's",
          code: `import { ShIconFrame } from "@shelveslabs/ui";

<ShIconFrame>
  <rect x="3" y="5" width="18" height="14" rx="2" />
  <path d="M3 10h18" />
</ShIconFrame>;`,
        },
      ],
    },
    {
      name: "ShArtBox",
      client: "The client's game art box",
      entry: ".",
      summary:
        "An item's art in portrait (2:3), square or landscape (16:9), with a caption and badges in the corner. Without an image, or if it fails, the title shows over the art. With `onActivate` it is a focus stop, and focus is the white 2 px ring.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Portrait", render: () => art("portrait", 140) },
            { label: "Focused", focus: ".sh-art-box", render: () => art("portrait", 140) },
            { label: "Square", render: () => art("square", 140) },
            { label: "Landscape", render: () => art("landscape", 220) },
          ],
        },
      ],
      examples: [
        {
          title: "Show game art",
          code: `import { ShArtBox, ShTag } from "@shelveslabs/ui";

<ShArtBox
  ratio="portrait"
  width={140}
  src={cover}
  title="Starfall"
  caption="Played today"
  badges={<ShTag label="New" tone="info" />}
  label="Starfall"
  onActivate={open}
/>;`,
        },
      ],
    },
    {
      name: "ShMediaCard",
      client: "The client's library cover, game row item and large first recent",
      entry: ".",
      summary:
        "Art with its text, as a focus stop: cover (2:3), square, wide (16:9) and featured. In a `ShShelf` the width follows the row's height (`itemHeight`, 171 for the native size and 120 for the compact one) and the featured card is 16:9 at that height; in a `ShTileGrid` the featured card takes two columns. The title sits under the art on wide cards, and a description or tags give the card a body. Without an image the art shows the plugin's `fill`, a color or gradient, and with the title under the art the fill carries no title over it, which suits a catalog entry.",
      panels: [
        {
          surface: "screen",
          states: [
            { label: "Row with the first one featured", render: () => shelf() },
            { label: "Focused", focus: ".sh-media-card:nth-child(2)", render: () => shelf() },
            { label: "Grid with a featured card", render: gallery },
            { label: "Wide with a body", render: wideCard },
            {
              label: "Catalog entries, focus on the second",
              focus: ".sh-media-card:nth-child(2)",
              render: catalog,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show a game on a shelf",
          code: `import { ShMediaCard, ShShelf } from "@shelveslabs/ui";

<ShShelf label="Recent">
  <ShMediaCard title="Starfall" art={cover} size="featured" caption="Played today" onActivate={open} />
  <ShMediaCard title="Tidewater" art={other} caption="Yesterday" onActivate={open} />
</ShShelf>;`,
        },
        {
          title: "Show catalog entries in a grid",
          code: `import { ShIcon, ShIconTile, ShMediaCard, ShTag, ShTileGrid } from "@shelveslabs/ui";

<ShTileGrid minWidth={240} label="Catalog">
  <ShMediaCard
    title="Clock Overlay"
    size="wide"
    fill="linear-gradient(135deg, #3a2a6e, #151b29)"
    icon={<ShIconTile icon={<ShIcon name="bell" />} background="#7a4fd1" size="md" />}
    description="A clock over every game"
    tags={<ShTag label="tool" />}
    onActivate={open}
  />
</ShTileGrid>;`,
        },
      ],
    },
    {
      name: "ShButtonMark",
      client: "The client's drawn controller buttons",
      entry: ".",
      summary:
        "A controller button drawn by the library, by contract name (`OK`, `CANCEL`, `BUMPER_LEFT`, `STEAM` and so on), with stick clicks and back buttons by the label printed on the Deck (`L3`, `R3`, `L4`, `R4`, `L5`, `R5`), in a wide circle or a slanted plate. The letter is a stroke of the drawing, never text. Without `label` the drawing is hidden, since the text beside it already says what it is.",
      panels: [{ surface: "page", states: [{ label: "Set of marks", render: marks }] }],
      examples: [
        {
          title: "Name a controller button",
          code: `import { ShButtonMark } from "@shelveslabs/ui";

<ShButtonMark button="OK" label="A" />;
<ShButtonMark button="R4" label="R4" />;`,
        },
      ],
    },
    {
      name: "ShKeyCombo",
      with: ["ShKey"],
      entry: ".",
      summary:
        "A combination of parts, each a controller button or a keyboard key (`ShKey`, with the plugin's text). A part pressed twice carries ×2 after it. `label` names the whole; without it the combination is hidden from assistive technology.",
      panels: [{ surface: "page", states: [{ label: "Controller and keyboard", render: combos }] }],
      examples: [
        {
          title: "Show a shortcut",
          code: `import { ShKeyCombo } from "@shelveslabs/ui";

<ShKeyCombo keys={[{ button: "STEAM" }, { button: "OK" }]} label="Steam and A" />;`,
        },
        {
          title: "Mix keys and presses",
          code: `import { ShKey, ShKeyCombo } from "@shelveslabs/ui";

<ShKeyCombo keys={[{ key: "Ctrl" }, { key: "K" }]} label="Ctrl and K" />;
<ShKeyCombo keys={[{ button: "R4", twice: true }]} label="R4 twice" />;
<ShKey>Esc</ShKey>;`,
        },
      ],
    },
    {
      name: "ShIconTile",
      with: ["ShMarkedIcon"],
      entry: ".",
      summary:
        "An item's icon on a square with its own background (small 30, medium 36, large 72), and the marked icon: a state by the shape of a dot (square, diamond, update triangle, ring), or a count with a cap or a text of up to four letters, always with the meaning in words. In a tab the plugin draws, the root on the `strip` surface follows the tab's color and font, the dot's ring is a cut-out of the icon (the tab's background shows through it in every state), and the tab's name is `nameWithMark(title, mark)`.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Tiles",
              render: () => (
                <div className="gallery-line">
                  <ShIconTile icon={<ShIcon name="sliders" />} background="#2f6fd6" />
                  <ShIconTile icon={<ShIcon name="bell" />} size="md" />
                  <ShIconTile icon={<ShIcon name="logs" />} size="lg" background="#3b5d33" />
                </div>
              ),
            },
            {
              label: "Marks on the strip and on the tile",
              render: () => (
                <div className="gallery-line">
                  <ShMarkedIcon
                    icon={<ShIcon name="sliders" />}
                    size="strip"
                    mark={{ state: "danger", label: "Home shelves disabled" }}
                  />
                  <ShMarkedIcon
                    icon={<ShIcon name="sliders" />}
                    size="strip"
                    mark={{ state: "warning", label: "Safe mode is on" }}
                  />
                  <ShMarkedIcon
                    icon={<ShIcon name="sliders" />}
                    size="strip"
                    mark={{ state: "update", label: "Update available" }}
                  />
                  <ShMarkedIcon
                    icon={<ShIcon name="bell" />}
                    size="tile"
                    mark={{ count: 120, label: "120 unread" }}
                  />
                  <ShMarkedIcon
                    icon={<ShIcon name="download" />}
                    size="tile"
                    mark={{ text: "NEW", label: "New version" }}
                  />
                </div>
              ),
            },
            {
              label: "In a plugin tab: rest, selected and focused",
              render: () => (
                <div className="gallery-line">
                  {(["rest", "selected", "focused"] as const).map((state) => (
                    <div key={state} className="gallery-tab" data-gallery-tab={state}>
                      <ShProvider pluginId="gallery-tab" surface="strip">
                        <ShMarkedIcon
                          icon={<ShIcon name="sliders" />}
                          size="strip"
                          mark={{ state: "danger", label: "Home shelves disabled" }}
                          labelInName
                        />
                      </ShProvider>
                    </div>
                  ))}
                  {(["rest", "selected", "focused"] as const).map((state) => (
                    <div key={state} className="gallery-tab" data-gallery-tab={state}>
                      <ShProvider pluginId="gallery-tab" surface="strip">
                        <ShMarkedIcon
                          icon={<ShIcon name="bell" />}
                          size="strip"
                          mark={{ count: 3, label: "3 unread" }}
                          labelInName
                        />
                      </ShProvider>
                    </div>
                  ))}
                </div>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Put an icon on a tile",
          code: `import { ShIcon, ShIconTile } from "@shelveslabs/ui";

<ShIconTile icon={<ShIcon name="sliders" />} background="#2f6fd6" size="md" />;`,
        },
        {
          title: "Mark an icon with a state or a count",
          code: `import { ShIcon, ShMarkedIcon } from "@shelveslabs/ui";

<ShMarkedIcon
  icon={<ShIcon name="sliders" />}
  size="strip"
  mark={{ state: "update", label: "Update available" }}
/>;
<ShMarkedIcon icon={<ShIcon name="bell" />} size="tile" mark={{ count: 120, label: "120 unread" }} />;`,
        },
        {
          title: "Name a tab with its mark",
          code: `import { ShIcon, ShMarkedIcon, nameWithMark } from "@shelveslabs/ui";

const mark = { state: "warning", label: "Safe mode is on" } as const;

<button aria-label={nameWithMark("Shelves", mark)}>
  <ShMarkedIcon icon={<ShIcon name="sliders" />} size="strip" mark={mark} labelInName />
</button>;`,
        },
      ],
    },
    {
      name: "ShQrCode",
      entry: "./qr-code",
      summary:
        "The plugin's text as a QR code (ISO/IEC 18004, byte mode, level M by default, versions 1 to 10): black modules on white with the quiet zone, in a single path, named as an image. A text too long to fit draws the `fallback`. It has its own entry, up to 4 KB.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "An address",
              render: () => (
                <ShQrCode
                  value="https://shelveslabs.github.io/guide"
                  label="Scan to open the guide"
                  size={140}
                />
              ),
            },
            {
              label: "Too long",
              render: () => (
                <ShQrCode
                  value={"x".repeat(400)}
                  label="Too long"
                  fallback={<span className="sh-text-note">shelveslabs.github.io</span>}
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show a link as a QR code",
          code: `import { ShQrCode } from "@shelveslabs/ui/qr-code";

<ShQrCode
  value="https://shelveslabs.github.io/guide"
  label="Scan to open the guide"
  size={140}
  fallback={<span>shelveslabs.github.io</span>}
/>;`,
        },
      ],
    },
  ],
};
