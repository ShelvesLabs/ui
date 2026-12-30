import { useState } from "react";
import {
  ShDurationField,
  ShFileRow,
  ShHoldButton,
  ShSecretField,
  ShSuggestSearch,
} from "@shelveslabs/ui/inputs";
import type { ShFileAnswer } from "@shelveslabs/ui/inputs";
import type { GalleryFamily } from "./types";

const noop = () => undefined;

function Secret(p: { shown?: boolean }) {
  const [value, setValue] = useState("sk-live-4f9a2c");
  return (
    <ShSecretField
      id={p.shown ? "secret-shown" : "secret"}
      label="API key"
      description="From your account page"
      value={value}
      onChange={setValue}
      showLabel="Show key"
      hideLabel="Hide key"
    />
  );
}

function Duration(p: { seconds?: boolean; id: string }) {
  const [value, setValue] = useState(p.seconds ? 1505 : 5400);
  return (
    <ShDurationField
      id={p.id}
      label={p.seconds ? "Break timer" : "Session limit"}
      value={value}
      onChange={setValue}
      step={p.seconds ? 15 : 900}
      seconds={p.seconds}
    />
  );
}

const GAMES = [
  { id: "starfall", label: "Starfall Voyage", detail: "Installed" },
  { id: "station", label: "Star Station", detail: "In the shelf Space" },
  { id: "stack", label: "Stacked", detail: "Not installed" },
];

function Suggest(p: { text: string }) {
  const [value, setValue] = useState(p.text);
  const found = GAMES.filter((g) => g.label.toLowerCase().includes(value.trim().toLowerCase()));
  return (
    <ShSuggestSearch
      label="Search games"
      placeholder="Search games"
      clearLabel="Clear"
      value={value}
      onChange={setValue}
      suggestions={value.trim() ? found : []}
      onPick={(id) => setValue(GAMES.find((g) => g.id === id)?.label ?? value)}
      listLabel="Suggestions"
    />
  );
}

const TEXTS = {
  button: "Open",
  busy: "Opening…",
  none: "No file chosen",
  failed: "Could not open",
};
const answer = (a: ShFileAnswer) => () => Promise.resolve(a);
const pending = () => new Promise<ShFileAnswer>(noop);

export const inputs: GalleryFamily = {
  id: "inputs",
  title: "inputs",
  summary:
    "Fields beyond the main entry's: a secret, a duration, a search with suggestions, a file asked from the host and a button held to confirm. From `@shelveslabs/ui/inputs`. The client has none of these pieces.",
  entries: [
    {
      name: "ShSecretField",
      entry: "./inputs",
      summary:
        "The client's text field with the text hidden and an eye button at the end of the box, which shows and hides it again; X on the box does the same, with the button's footer text. It starts hidden, and the button's name says what it will do.",
      panels: [
        {
          surface: "page",
          states: [
            { label: "Hidden", inset: true, render: () => <Secret /> },
            {
              label: "Box focused",
              inset: true,
              focus: ".sh-secret__box",
              render: () => <Secret />,
            },
            {
              label: "Shown",
              inset: true,
              open: ".sh-circle-btn",
              render: () => <Secret shown />,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Ask for an API key",
          code: `import { ShSecretField } from "@shelveslabs/ui/inputs";

<ShSecretField
  id="api-key"
  label="API key"
  value={value}
  onChange={setValue}
  showLabel="Show key"
  hideLabel="Hide key"
/>;`,
        },
      ],
    },
    {
      name: "ShDurationField",
      entry: "./inputs",
      summary:
        "A duration in the field's box, as `h:mm` or, with `seconds`, `h:mm:ss`. While it is edited, from A to A or B, left and right move by the amount set, never below zero or above `max`; X, a click or a tap lets the user type, and the last part counts the smallest unit shown, so typing 90 means 90 minutes.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Hours and minutes",
              inset: true,
              render: () => <Duration id="duration-hm" />,
            },
            {
              label: "Focused, with seconds",
              inset: true,
              focus: ".sh-stepped",
              render: () => <Duration id="duration-s" seconds />,
            },
            {
              label: "Being edited",
              inset: true,
              focus: ".sh-stepped",
              open: ".sh-stepped",
              render: () => <Duration id="duration-edit" />,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Set a time limit",
          code: `import { ShDurationField } from "@shelveslabs/ui/inputs";

<ShDurationField
  id="session-limit"
  label="Session limit"
  value={seconds}
  onChange={setSeconds}
  max={43200}
/>;`,
        },
      ],
    },
    {
      name: "ShSuggestSearch",
      entry: "./inputs",
      summary:
        "The library's search field with the caller's suggestions right below it, in the menus' own list, while there is text and at least one suggestion. Down enters them, A picks one, and B on one goes back to the field. The caller finds and orders the suggestions.",
      panels: [
        {
          surface: "sidecar",
          states: [
            { label: "With suggestions", inset: true, render: () => <Suggest text="sta" /> },
            {
              label: "Suggestion focused",
              inset: true,
              focus: ".sh-choice:first-child",
              render: () => <Suggest text="sta" />,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Suggest games as the user types",
          code: `import { ShSuggestSearch } from "@shelveslabs/ui/inputs";

<ShSuggestSearch
  label="Search games"
  placeholder="Search games"
  clearLabel="Clear"
  value={value}
  onChange={setValue}
  suggestions={found}
  onPick={open}
  listLabel="Suggestions"
/>;`,
        },
      ],
    },
    {
      name: "ShFileRow",
      entry: "./inputs",
      summary:
        "A file asked through the host's port: the label, the chosen file's name under it, and the button that asks. While the request is open, the button shows busy and does not ask again; a picker closed without a file keeps the earlier one, and a failure shows in the danger tone with a ✗.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "No file",
              render: () => <ShFileRow label="Import backup" pick={pending} texts={TEXTS} />,
            },
            {
              label: "Asking",
              open: ".sh-btn",
              render: () => <ShFileRow label="Import backup" pick={pending} texts={TEXTS} />,
            },
            {
              label: "Chosen",
              open: ".sh-btn",
              render: () => (
                <ShFileRow
                  label="Import backup"
                  pick={answer({ ok: true, name: "shelves-2026-12.json" })}
                  texts={TEXTS}
                />
              ),
            },
            {
              label: "Failed",
              open: ".sh-btn",
              render: () => (
                <ShFileRow
                  label="Import backup"
                  name="old.json"
                  pick={answer({
                    ok: false,
                    reason: "too-large",
                    message: "The file is over 8 MiB",
                  })}
                  texts={TEXTS}
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Ask the host for a file",
          code: `import { ShFileRow } from "@shelveslabs/ui/inputs";

<ShFileRow
  label="Import backup"
  pick={askForFile}
  texts={{ button: "Open", busy: "Opening…", none: "No file chosen", failed: "Could not open" }}
/>;`,
        },
      ],
    },
    {
      name: "ShHoldButton",
      entry: "./inputs",
      summary:
        "A button that acts only after it is held, for what cannot be undone: a bar fills along its foot while A, Enter, Space or a pointer holds it, and releasing early does nothing. With reduced motion, the bar shows full while it is held. The footer text for A says to hold.",
      panels: [
        {
          surface: "qam",
          states: [
            {
              label: "Resting",
              inset: true,
              render: () => (
                <ShHoldButton onConfirm={noop} variant="danger">
                  Delete all data
                </ShHoldButton>
              ),
            },
            {
              label: "Focused",
              inset: true,
              focus: ".sh-hold",
              render: () => (
                <ShHoldButton onConfirm={noop} variant="danger">
                  Delete all data
                </ShHoldButton>
              ),
            },
            {
              label: "Focused, held to the end",
              inset: true,
              focus: ".sh-hold",
              mark: [".sh-hold", "data-sh-hold", "done"],
              render: () => (
                <ShHoldButton onConfirm={noop} variant="danger">
                  Delete all data
                </ShHoldButton>
              ),
            },
            {
              label: "Secondary, held",
              inset: true,
              mark: [".sh-hold", "data-sh-hold", "done"],
              render: () => <ShHoldButton onConfirm={noop}>Reset layout</ShHoldButton>,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Hold to confirm a deletion",
          code: `import { ShHoldButton } from "@shelveslabs/ui/inputs";

<ShHoldButton variant="danger" onConfirm={deleteAll}>
  Delete all data
</ShHoldButton>;`,
        },
      ],
    },
  ],
};
