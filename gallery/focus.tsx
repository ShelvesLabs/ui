import { ShFocusable } from "@shelveslabs/ui";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

const ownPiece = () => (
  <ShFocusable className="gallery-own-piece" onActivate={noop}>
    Weather · 21°
  </ShFocusable>
);

export const focus: GalleryFamily = {
  id: "focus",
  title: "focus",
  summary:
    "Every piece follows the client's focus: with the host's focus target, each one joins gamepad navigation (A, B, X, Y, D-pad, L1 and R1, and the footer hints); without it, it is a plain element that Tab reaches. Each piece shows focus in its own look; one with no look of its own gets the 2 px white ring.",
  entries: [
    {
      name: "ShFocusable",
      client: "the client's focus target, focus ring and button codes",
      entry: ".",
      summary:
        "The focus stop of every piece in the library: the host's focus target when the port has one, otherwise an element that Tab reaches and that click, Enter or Space activate. `focusElement` moves focus through `focus.moveTo` or the element itself; the button codes (`ButtonCodesPort`) have no look of their own.",
      panels: [
        {
          surface: "inline",
          states: [
            { label: "A plugin's own piece", render: ownPiece },
            { label: "Focused", focus: ".sh-focusable", render: ownPiece },
          ],
        },
      ],
      examples: [
        {
          title: "Make your own piece a focus stop",
          code: `import { ShFocusable } from "@shelveslabs/ui";

<ShFocusable className="weather-chip" onActivate={open} onSecondary={refresh}>
  Weather · 21°
</ShFocusable>`,
        },
        {
          title: "Move focus to an element",
          code: `import { focusElement, useSh } from "@shelveslabs/ui";

const { ui } = useSh();
focusElement(ui, list.current?.querySelector("button"));`,
        },
      ],
    },
  ],
};
