import { useState } from "react";
import { ShButton, ShKeyValue, ShSegmented, ShToggleRow } from "@shelveslabs/ui";
import { ShFigure, ShPicturePreview, ShSlideStrip, ShSlides } from "@shelveslabs/ui/slides";
import type { GalleryFamily } from "./types";

const noop = () => undefined;

const CARDS = [
  { heading: "Your year", value: "214", label: "games launched", detail: "1 Jan to 30 Nov" },
  {
    heading: "Your shelves",
    value: "Short sessions",
    label: "the shelf you used most",
    detail: "88 launches",
  },
  {
    heading: "Your discoveries",
    value: "12",
    label: "games started for the first time",
    detail: "4 after a long break",
  },
];

function Recap(p: { start?: number; reduced?: boolean }) {
  const [index, setIndex] = useState(p.start ?? 0);
  const card = CARDS[index];
  return (
    <div style={{ height: 420 }}>
      <ShSlides
        count={CARDS.length}
        index={index}
        onIndexChange={setIndex}
        label="Your year in games"
        positionText={`${index + 1} of ${CARDS.length}`}
        heading={card.heading}
        actions={<ShButton onActivate={() => setIndex(CARDS.length - 1)}>Skip</ShButton>}
        onOptions={noop}
        optionsLabel="Save picture"
        reducedMotion={p.reduced}
      >
        <ShFigure size="hero" value={card.value} label={card.label} detail={card.detail} />
      </ShSlides>
    </div>
  );
}

const personality = () => (
  <div className="gallery-stack">
    <ShFigure value="The Curator" label="your main personality" />
    <ShKeyValue
      ariaLabel="Evidence"
      items={[
        { key: "value", label: "Shelf changes", value: "46" },
        { key: "threshold", label: "Threshold", value: "20" },
        { key: "period", label: "Period", value: "1 Jan to 30 Nov", mono: false },
      ]}
    />
  </div>
);

function Export() {
  const [ratio, setRatio] = useState("9:16");
  const [hidden, setHidden] = useState(false);
  const size = { "9:16": [1080, 1920], "1:1": [1080, 1080], "16:9": [1920, 1080] }[ratio] ?? [
    1080, 1920,
  ];
  return (
    <div className="gallery-stack">
      <ShSegmented
        ariaLabel="Ratio"
        value={ratio}
        onChange={setRatio}
        options={["9:16", "1:1", "16:9"].map((r) => ({ value: r, label: r }))}
      />
      <ShPicturePreview
        width={size[0]}
        height={size[1]}
        maxHeight={220}
        label={`Picture, ${ratio}`}
      >
        <div style={{ background: "linear-gradient(160deg, #2f6fd6, #12233f)" }} />
      </ShPicturePreview>
      <ShToggleRow label="Hide game and shelf names" checked={hidden} onChange={setHidden} />
    </div>
  );
}

export const slides: GalleryFamily = {
  id: "slides",
  title: "slides",
  summary:
    "Screens that go by one at a time, with a strip showing where you are: a yearly recap, a tour, a carousel. From `@shelveslabs/ui/slides`.",
  entries: [
    {
      name: "ShSlides",
      entry: "./slides",
      summary:
        "A focus stop that takes the whole place: the strip and the actions on top, the optional heading and the current screen. Right, R1 and A go forward; left and L1 go back; at the ends the press carries on. A tap on the right half goes forward and on the left half back. The plugin holds the index and gives the position text, which only a screen reader hears, together with the screen that comes in. The new screen fades in, and nothing moves with reduced motion, the plugin's or the system's. B and Y call what the plugin gives, with its footer text.",
      panels: [
        {
          surface: "screen",
          states: [
            { label: "First screen", render: () => <Recap /> },
            {
              label: "Focused, second screen",
              focus: ".sh-slides",
              render: () => <Recap start={1} reduced />,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show a recap",
          code: `import { useState } from "react";
import { ShFigure, ShSlides } from "@shelveslabs/ui/slides";

function Recap() {
  const [index, setIndex] = useState(0);
  return (
    <ShSlides
      count={3}
      index={index}
      onIndexChange={setIndex}
      label="Your year in games"
      positionText={\`\${index + 1} of 3\`}
      heading="Your year"
      onCancel={close}
    >
      <ShFigure size="hero" value="214" label="games launched" />
    </ShSlides>
  );
}`,
        },
      ],
    },
    {
      name: "ShSlideStrip",
      entry: "./slides",
      summary:
        "The strip of where you are, by shape only: one part per screen, as bars that fill or as dots, for a carousel. It is hidden from assistive technology, which hears the position through the screens' text, and it is never a focus stop.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Bars",
              inset: true,
              render: () => <ShSlideStrip count={6} index={2} />,
            },
            {
              label: "Dots",
              inset: true,
              render: () => <ShSlideStrip count={5} index={1} variant="dots" />,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show a strip of dots",
          code: `import { ShSlideStrip } from "@shelveslabs/ui/slides";

<ShSlideStrip count={5} index={1} variant="dots" />;`,
        },
      ],
    },
    {
      name: "ShFigure",
      entry: "./slides",
      summary:
        "A number read in a moment, over its label and with an optional detail, as text and never a focus stop of its own. `hero` is for the number the screen is about (72 px, 52 in the compact size), and the large size for the others (40 and 30).",
      panels: [
        {
          surface: "page",
          states: [{ label: "With its evidence", inset: true, render: personality }],
        },
      ],
      examples: [
        {
          title: "Show a number",
          code: `import { ShFigure } from "@shelveslabs/ui/slides";

<ShFigure size="hero" value="214" label="games launched" detail="1 Jan to 30 Nov" />;`,
        },
      ],
    },
    {
      name: "ShPicturePreview",
      entry: "./slides",
      summary:
        "The preview of an image in its own proportion, as wide as its place and, with `maxHeight`, never taller than it; what the plugin drew goes inside, a canvas or the image. It is an image named by the plugin, and nothing inside it is clipped by the corners.",
      panels: [
        {
          surface: "modal",
          states: [{ label: "In the three proportions", inset: true, render: () => <Export /> }],
        },
      ],
      examples: [
        {
          title: "Preview a picture",
          code: `import { ShPicturePreview } from "@shelveslabs/ui/slides";

<ShPicturePreview width={1080} height={1920} maxHeight={220} label="Picture, 9:16">
  <canvas ref={canvas} />
</ShPicturePreview>;`,
        },
      ],
    },
  ],
};
