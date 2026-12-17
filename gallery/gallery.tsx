import { useState } from "react";
import { ShMediaCard } from "@shelveslabs/ui";
import { ShCarousel, ShImageViewer } from "@shelveslabs/ui/gallery";
import type { GalleryFamily } from "./types";

const noop = () => undefined;

const GAMES = [
  "Starfall Voyage",
  "Tidewater",
  "Low Orbit",
  "Kettle Moss",
  "Clock Corner",
  "Ferry Lights",
  "Ash Garden",
];
const HUES = ["#3a6ea5", "#2e7d5b", "#7a4fa0", "#a5643a"];

// Sample art drawn in place: a gradient in each game's hue.
const cover = (at: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 3"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="${HUES[at % 4]}"/><stop offset="1" stop-color="#11161d"/></linearGradient></defs><rect width="2" height="3" fill="url(#g)"/></svg>`,
  )}`;

const SHOT = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"><defs><linearGradient id="s" x2="0" y2="1"><stop offset="0" stop-color="#2f6fd6"/><stop offset="1" stop-color="#12233f"/></linearGradient></defs><rect width="16" height="9" fill="url(#s)"/><circle cx="12" cy="2.5" r="1.2" fill="#f4d58d"/><path d="M0 9 5 4.5 8 7l3-2.5L16 9z" fill="#0b1626"/></svg>',
)}`;

function Recent(p: { perPage: number; start?: number }) {
  const [page, setPage] = useState(p.start ?? 0);
  const pages = Math.ceil(GAMES.length / p.perPage);
  return (
    <ShCarousel
      perPage={p.perPage}
      page={page}
      onPageChange={setPage}
      label="Recently played"
      positionText={`Page ${page + 1} of ${pages}`}
      previousLabel="Previous page"
      nextLabel="Next page"
    >
      {GAMES.map((game, at) => (
        <ShMediaCard
          key={game}
          title={game}
          art={cover(at)}
          caption="This week"
          onActivate={noop}
        />
      ))}
    </ShCarousel>
  );
}

const viewer = () => (
  <div style={{ height: 240 }}>
    <ShImageViewer
      src={SHOT}
      label="Screenshot of Starfall Voyage"
      zoomLabel="Zoom in"
      fitLabel="Fit"
      onCancel={noop}
    />
  </div>
);

export const gallery: GalleryFamily = {
  id: "gallery",
  title: "gallery",
  summary:
    "Items and images seen a little at a time: a carousel that shows one page of items at once and a viewer for one image, from `@shelveslabs/ui/gallery`.",
  entries: [
    {
      name: "ShCarousel",
      entry: "./gallery",
      summary:
        "A page of items side by side, each one a focus stop of the plugin's own, over the page dots. L1 and R1 change the page from anywhere inside, with the buttons' footer texts, and focus goes to the first item of the new page. The buttons around the dots do the same for the pointer and fade at the ends. A screen reader hears the position the plugin writes.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "First page", render: () => <Recent perPage={3} /> },
            {
              label: "Focused on an item, second page",
              focus: ".sh-carousel__track > :first-child",
              render: () => <Recent perPage={3} start={1} />,
            },
          ],
        },
        {
          surface: "qam",
          states: [{ label: "Two per page", render: () => <Recent perPage={2} /> }],
        },
      ],
      examples: [
        {
          title: "Page through recent games",
          code: `import { useState } from "react";
import { ShMediaCard } from "@shelveslabs/ui";
import { ShCarousel } from "@shelveslabs/ui/gallery";

function Recent({ games }: { games: { id: string; title: string; art: string }[] }) {
  const [page, setPage] = useState(0);
  return (
    <ShCarousel
      perPage={3}
      page={page}
      onPageChange={setPage}
      label="Recently played"
      positionText={\`Page \${page + 1} of \${Math.ceil(games.length / 3)}\`}
      previousLabel="Previous page"
      nextLabel="Next page"
    >
      {games.map((game) => (
        <ShMediaCard key={game.id} title={game.title} art={game.art} onActivate={open} />
      ))}
    </ShCarousel>
  );
}`,
        },
      ],
    },
    {
      name: "ShImageViewer",
      entry: "./gallery",
      summary:
        "An image as large as its place, whole over black. A or a click zooms in and back to whole, with a footer text for each state. Zoomed in, the D-pad moves across the image until its edge meets the place's, and there the press carries on. B calls what the plugin gives as `onCancel`. The place has no rounded corner, since it clips the image as it moves.",
      panels: [
        {
          surface: "modal",
          states: [
            { label: "Whole", render: viewer },
            {
              label: "Focused, zoomed in",
              focus: ".sh-image-viewer",
              open: ".sh-image-viewer",
              render: viewer,
            },
          ],
        },
      ],
      examples: [
        {
          title: "View a screenshot",
          code: `import { ShImageViewer } from "@shelveslabs/ui/gallery";

<ShImageViewer
  src={screenshot}
  label="Screenshot of Starfall"
  zoomLabel="Zoom in"
  fitLabel="Fit"
  onCancel={close}
/>;`,
        },
      ],
    },
  ],
};
