import { useEffect, useRef, useState } from "react";
import { ShExpandableText, ShTree } from "@shelveslabs/ui/disclosure";
import type { ShTreeNode } from "@shelveslabs/ui/disclosure";
import type { GalleryFamily } from "./types";

const NODES: ShTreeNode[] = [
  {
    id: "home",
    label: "Home",
    meta: "3",
    children: [
      {
        id: "screenshots",
        label: "Screenshots",
        meta: "2",
        children: [
          { id: "starfall", label: "Starfall Voyage", meta: "48" },
          { id: "tidewater", label: "Tidewater", meta: "12" },
        ],
      },
      { id: "backups", label: "Backups", meta: "5" },
      { id: "downloads", label: "Downloads" },
    ],
  },
  { id: "card", label: "microSD card", children: [{ id: "games", label: "Games" }] },
];

function Folders(p: { pick?: boolean }) {
  const [open, setOpen] = useState(["home", "screenshots"]);
  const [selected, setSelected] = useState("backups");
  return (
    <ShTree
      nodes={NODES}
      label="Folders"
      open={open}
      onOpenChange={setOpen}
      onSelect={p.pick ? setSelected : undefined}
      selected={selected}
    />
  );
}

const ABOUT =
  "This plugin replaces the Home screen's recent games with shelves of your own: smart shelves that follow a filter, manual shelves you order by hand and shelves from other stores. Each shelf keeps its own sort, its own size and its own place, and the panel lets you turn any of them on and off without leaving the game.";

const about = () => (
  <ShExpandableText lines={3} moreLabel="More" lessLabel="Less">
    {ABOUT}
  </ShExpandableText>
);

// Opened once its button shows, which takes the text's first measure after the stylesheet is in.
function Opened() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = setInterval(() => {
      const toggle = box.current?.querySelector<HTMLElement>(".sh-expandable__toggle");
      if (!toggle) return;
      toggle.click();
      clearInterval(id);
    }, 20);
    return () => clearInterval(id);
  }, []);
  return <div ref={box}>{about()}</div>;
}

export const disclosure: GalleryFamily = {
  id: "disclosure",
  title: "disclosure",
  summary:
    "What opens to show more: a tree of items and a text cut to a few lines, from `@shelveslabs/ui/disclosure`.",
  entries: [
    {
      name: "ShTree",
      entry: "./disclosure",
      summary:
        "A tree whose items are library rows, each level one indent further after the arrow, which turns as the branch opens. Right opens a closed branch; left closes an open one or goes up to the parent. Without `onSelect`, A opens and closes the branch; with it, A picks the item, shown selected like the chosen items of a list, and the arrow opens and closes for the pointer. The caller holds the open branches.",
      panels: [
        {
          surface: "sidecar",
          states: [
            { label: "Two branches open", render: () => <Folders /> },
            {
              label: "Focused, with selection",
              focus: "[data-sh-tree-id='screenshots']",
              render: () => <Folders pick />,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show folders",
          code: `import { useState } from "react";
import { ShTree } from "@shelveslabs/ui/disclosure";

const nodes = [
  { id: "home", label: "Home", children: [{ id: "backups", label: "Backups", meta: "5" }] },
  { id: "card", label: "microSD card" },
];

function Folders() {
  const [open, setOpen] = useState(["home"]);
  return <ShTree nodes={nodes} label="Folders" open={open} onOpenChange={setOpen} />;
}`,
        },
        {
          title: "Pick an item",
          code: `import { useState } from "react";
import { ShTree } from "@shelveslabs/ui/disclosure";

function Picker() {
  const [open, setOpen] = useState<string[]>([]);
  const [selected, setSelected] = useState("backups");
  return (
    <ShTree
      nodes={nodes}
      label="Folders"
      open={open}
      onOpenChange={setOpen}
      onSelect={setSelected}
      selected={selected}
    />
  );
}`,
        },
      ],
    },
    {
      name: "ShExpandableText",
      entry: "./disclosure",
      summary:
        "A text cut to the given number of lines, with a link-style button under it that shows the rest and cuts it again. The button shows only when something is cut, and tells a screen reader whether the text is open.",
      panels: [
        {
          surface: "qam",
          states: [
            { label: "Cut", inset: true, render: about },
            {
              label: "Focused on the button",
              inset: true,
              focus: ".sh-expandable__toggle",
              render: about,
            },
            { label: "Open", inset: true, render: () => <Opened /> },
          ],
        },
      ],
      examples: [
        {
          title: "Cut a long text",
          code: `import { ShExpandableText } from "@shelveslabs/ui/disclosure";

<ShExpandableText lines={3} moreLabel="More" lessLabel="Less">
  {description}
</ShExpandableText>;`,
        },
      ],
    },
  ],
};
