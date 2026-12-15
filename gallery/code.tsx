import { ShCodeBlock, ShCopyButton } from "@shelveslabs/ui/code";
import type { GalleryFamily } from "./types";

const TEXTS = { copy: "Copy", done: "Copied", failed: "Could not copy" };
const copied = () => Promise.resolve({ ok: true });
const refused = () => Promise.resolve({ ok: false });

const SETTINGS = `{
  "shelves": [
    { "id": "recent", "source": "library", "order": "last-played" },
    { "id": "short", "source": "smart", "filter": { "playtime": { "below": 120 } } }
  ],
  "home": { "replaceRecents": true, "rows": 4 }
}`;

const COMMAND = "shps validate";

const settingsBlock = (lines?: number, wrap?: boolean) => (
  <ShCodeBlock
    code={SETTINGS}
    title="settings.json"
    lines={lines}
    wrap={wrap}
    copy={copied}
    texts={TEXTS}
  />
);

export const code: GalleryFamily = {
  id: "code",
  title: "code",
  summary:
    "Code and configuration as written, and a button that copies a text, from `@shelveslabs/ui/code`. Copying goes through the function the plugin passes, the host's when it has one; the library never reaches the clipboard on its own.",
  entries: [
    {
      name: "ShCodeBlock",
      entry: "./code",
      summary:
        "Text in a monospaced font on the row panel, under an optional head with the title and a copy button. Long lines scroll sideways, or wrap with `wrap`. The body is a focus stop only when the text does not fit: up and down scroll a line, left and right a few characters, and both pass focus on at the end; X copies.",
      panels: [
        {
          surface: "sidecar",
          states: [
            { label: "With title and copy", inset: true, render: () => settingsBlock() },
            {
              label: "Focused body, four lines",
              inset: true,
              focus: ".sh-code__body",
              render: () => settingsBlock(4),
            },
            {
              label: "Wrapped lines",
              inset: true,
              render: () => settingsBlock(undefined, true),
            },
            {
              label: "Without a head",
              inset: true,
              render: () => <ShCodeBlock code={COMMAND} label="Command" />,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show a configuration file",
          code: `import { ShCodeBlock } from "@shelveslabs/ui/code";

<ShCodeBlock
  code={json}
  title="settings.json"
  copy={host.copyText}
  texts={{ copy: "Copy", done: "Copied", failed: "Could not copy" }}
/>;`,
        },
        {
          title: "Wrap long lines",
          code: `import { ShCodeBlock } from "@shelveslabs/ui/code";

<ShCodeBlock code={json} label="Settings" lines={6} wrap />;`,
        },
      ],
    },
    {
      name: "ShCopyButton",
      entry: "./code",
      summary:
        "A button with the copy icon and the plugin's label. Activating it passes the text to the plugin's function once, and the button is busy until it answers. The answer, copied with a check mark or the failure in the danger tone, stays until focus leaves or the text changes. The square shape shows only the icon, named by the label or the answer.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Rest",
              inset: true,
              render: () => <ShCopyButton text={COMMAND} copy={copied} texts={TEXTS} />,
            },
            {
              label: "Focused",
              inset: true,
              focus: ".sh-btn",
              render: () => <ShCopyButton text={COMMAND} copy={copied} texts={TEXTS} />,
            },
            {
              label: "Copied",
              inset: true,
              open: ".sh-btn",
              render: () => <ShCopyButton text={COMMAND} copy={copied} texts={TEXTS} />,
            },
            {
              label: "Failed",
              inset: true,
              open: ".sh-btn",
              render: () => <ShCopyButton text={COMMAND} copy={refused} texts={TEXTS} />,
            },
            {
              label: "Square",
              inset: true,
              render: () => (
                <ShCopyButton text={COMMAND} copy={copied} texts={TEXTS} shape="square" />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Copy a command",
          code: `import { ShCopyButton } from "@shelveslabs/ui/code";

<ShCopyButton
  text="shps validate"
  copy={host.copyText}
  texts={{ copy: "Copy", done: "Copied", failed: "Could not copy" }}
/>;`,
        },
        {
          title: "Show only the icon",
          code: `import { ShCopyButton } from "@shelveslabs/ui/code";

<ShCopyButton text={command} copy={host.copyText} texts={texts} shape="square" />;`,
        },
      ],
    },
  ],
};
