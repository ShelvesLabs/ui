import { ShSteps } from "@shelveslabs/ui";
import { useId } from "react";
import {
  ShBlock,
  ShButton,
  ShComboDialog,
  ShConfirm,
  ShDialogButtons,
  ShFolderRow,
  ShModal,
  ShPillTabs,
  ShProgress,
  ShRow,
  ShSearchField,
  ShStatusLine,
  ShTag,
  ShTextField,
  ShToggleRow,
} from "@shelveslabs/ui";
import { noop } from "./types";
import type { GalleryFamily } from "./types";

const STAGES = [
  { id: "choose", label: "Choose" },
  { id: "review", label: "Review" },
  { id: "done", label: "Done" },
];

const pair = (confirm: string) => (
  <>
    <ShButton shape="wide" onActivate={noop}>
      Cancel
    </ShButton>
    <ShButton shape="wide" variant="primary" onActivate={noop}>
      {confirm}
    </ShButton>
  </>
);

function AddSource() {
  const id = useId();
  return (
    <ShModal
      title="Add source"
      description="The address of a catalog you trust."
      actions={pair("Add")}
    >
      <ShTextField
        id={id}
        label="Address"
        value="https://example.org/catalog.json"
        onChange={noop}
      />
    </ShModal>
  );
}

const uninstalling = () => (
  <ShModal title="Uninstalling Weather Station" description="Its tab closes when this ends.">
    <ShProgress label="Uninstalling" value={60} />
    <ShStatusLine state="ok" label="Backend stopped" detail="Removing its files" />
  </ShModal>
);

const addRule = () => (
  <ShModal
    size="wide"
    title="Add rule"
    actions={
      <ShButton shape="wide" onActivate={noop}>
        Cancel
      </ShButton>
    }
  >
    <ShSearchField label="Search rules" placeholder="Search rules" value="" onChange={noop} />
    <ShRow label="Installed" description="Only games on this device" onActivate={noop} />
    <ShRow label="Playtime" description="More or less than a number of hours" onActivate={noop} />
  </ShModal>
);

const nestedSwitches = () => (
  <ShModal title="Event" description="Until Sunday" actions={pair("Done")} onCancel={noop}>
    <ShToggleRow label="Event look" description="Colors and drawings" checked onChange={noop}>
      <ShToggleRow label="Colors" description="On every screen" checked onChange={noop} />
    </ShToggleRow>
    <ShToggleRow label="Event shelf" description="9 games" checked onChange={noop} />
    <div className="gallery-line" aria-hidden="true">
      <strong>Event picks</strong>
      <ShTag label="Event" filled />
    </div>
  </ShModal>
);

const install = () => (
  <ShConfirm
    title="Install Clock Overlay?"
    description="It can draw over games and read the battery level."
    confirmLabel="Install"
    cancelLabel="Cancel"
    onConfirm={noop}
  />
);

const uninstall = () => (
  <ShConfirm
    title="Uninstall Weather Station?"
    description="Its settings stay unless you delete them too."
    confirmLabel="Uninstall"
    cancelLabel="Cancel"
    middle={{ label: "Also delete data", onActivate: noop }}
    destructive
    onConfirm={noop}
  />
);

const sizeModal = (size: "narrow" | "regular" | "wide") => (
  <ShModal
    title="Rename shelf"
    description={`The ${size} frame.`}
    size={size}
    actions={pair("Save")}
    onCancel={noop}
  >
    <ShRow label="Recently played" onActivate={noop} />
  </ShModal>
);

const editor = () => (
  <ShModal
    title="Edit shelf: Ready to go"
    size="expanded"
    titleControl={<ShToggleRow label="On Home" checked onChange={noop} />}
    strip={<ShSearchField label="Title" value="Ready to go" onChange={noop} />}
    tabs={
      <ShPillTabs
        ariaLabel="Parts"
        active="source"
        onChange={noop}
        tabs={[
          { id: "source", label: "Source" },
          { id: "visual", label: "Visual" },
          { id: "display", label: "Display" },
        ]}
      />
    }
    actions={pair("Save")}
    onCancel={noop}
  >
    <ShRow label="Source" description="Where the shelf takes its games from" onActivate={noop} />
    <ShRow label="Library section" description="Installed" onActivate={noop} />
    <ShRow label="Game limit" description="40" onActivate={noop} />
  </ShModal>
);

const starting = () => (
  <ShModal
    title="New shelf"
    size="expanded"
    aside={
      <ShBlock>
        <strong>Library section</strong>
        <span>One of the 13 sections of your library.</span>
      </ShBlock>
    }
    actions={pair("Create")}
    onCancel={noop}
  >
    <ShRow label="Library section" description="One of the 13 sections" onActivate={noop} />
    <ShRow label="Filter" description="Your whole library, narrowed by rules" onActivate={noop} />
    <ShRow label="Empty shelf" description="Add games one by one" onActivate={noop} />
  </ShModal>
);

const comboDialog = () => (
  <ShComboDialog
    title="Press the new combination"
    hint="Hold up to three buttons, then let go."
    onDone={noop}
    onCancel={noop}
    cancelLabel="Cancel"
  />
);

export const dialogs: GalleryFamily = {
  id: "dialogs",
  title: "dialogs",
  summary:
    "Dialogs open on the host's modal stack (`useShModal`, `useShConfirm`); without one, the caller draws the dialog in place, as the states here do.",
  entries: [
    {
      name: "ShModal",
      with: ["useShModal", "useShDialogs"],
      client: "the client's modal layer, dialog frame, and progress and text dialogs",
      entry: ".",
      summary:
        "A dialog with free content (fields, a search, a list, a progress) and wide buttons side by side at the foot; drawn inside the host's frame when it has one. `size` picks the frame: `narrow` (440), `regular` (640, the default), `wide` (960, for lists) and `full`, which takes the whole place minus the margins. The width never comes from the content, and the height goes up to the place's: the nearest size container, which the host declares when it draws dialogs in a box of its own, else the screen. `strip` and `tabs` add a fixed band and tabs under the title.",
      panels: [
        {
          surface: "modal",
          states: [
            { label: "Text entry", render: () => <AddSource /> },
            { label: "Field focused", focus: ".sh-input", render: () => <AddSource /> },
            { label: "With progress", render: uninstalling },
            { label: "Nested switches and a preview", render: nestedSwitches },
            { label: "Wide, with a list", render: addRule },
            { label: "Narrow", render: () => sizeModal("narrow") },
          ],
        },
        {
          surface: "screen",
          states: [
            { label: "Expanded, for an editor", render: editor },
            { label: "Expanded, with a preview beside the body", render: starting },
          ],
        },
      ],
      examples: [
        {
          title: "Ask for a value in a dialog",
          code: `import { ShButton, ShModal, ShTextField } from "@shelveslabs/ui";

<ShModal
  title="Add source"
  description="The address of a catalog you trust."
  onCancel={close}
  actions={
    <>
      <ShButton shape="wide" onActivate={close}>Cancel</ShButton>
      <ShButton shape="wide" variant="primary" onActivate={add}>Add</ShButton>
    </>
  }
>
  <ShTextField id="address" label="Address" value={value} onChange={setValue} />
</ShModal>;`,
        },
        {
          title: "Open it on the host's modal stack",
          code: `import { ShModal, useShModal } from "@shelveslabs/ui";

const open = useShModal();
const dialog = <ShModal title="Rename shelf" onCancel={close}>{fields}</ShModal>;

// false when the host has no modal stack: draw the dialog in place.
const show = () => {
  if (!open(dialog)) setInline(true);
};`,
        },
        {
          title: "Or hold it in place of the page",
          code: `import { ShModal, useShDialogs } from "@shelveslabs/ui";

const dialogs = useShDialogs();
const rename = () =>
  dialogs.open((close) => <ShModal title="Rename shelf" onCancel={close}>{fields}</ShModal>);

return dialogs.held ?? <ShelfPage onRename={rename} />;`,
        },
      ],
    },
    {
      name: "ShConfirm",
      with: ["useShConfirm"],
      client: "the client's confirmation dialog",
      entry: ".",
      summary:
        "A single decision: the host's confirm prompt, or the same layout drawn in place, with an optional third button between cancel and confirm. `destructive` marks the action that deletes.",
      panels: [
        {
          surface: "modal",
          states: [
            { label: "Default", render: install },
            {
              label: "Cancel focused",
              focus: ".sh-confirm__actions .sh-btn:first-child",
              render: install,
            },
            {
              label: "Destructive, three buttons, confirm focused",
              focus: ".sh-confirm__actions .sh-btn:last-child",
              render: uninstall,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Confirm an install",
          code: `import { ShConfirm } from "@shelveslabs/ui";

<ShConfirm
  title="Install Clock Overlay?"
  description="It can draw over games and read the battery level."
  confirmLabel="Install"
  cancelLabel="Cancel"
  onConfirm={install}
/>;`,
        },
        {
          title: "Confirm a deletion with a third button",
          code: `<ShConfirm
  title="Uninstall Weather Station?"
  confirmLabel="Uninstall"
  cancelLabel="Cancel"
  middle={{ label: "Also delete data", onActivate: removeData }}
  destructive
  onConfirm={uninstall}
/>;`,
        },
        {
          title: "Open it on the host's modal stack",
          code: `import { useShConfirm } from "@shelveslabs/ui";

const confirm = useShConfirm();

const ask = () => {
  const props = { title: "Remove the rule?", confirmLabel: "Remove", cancelLabel: "Cancel", onConfirm: remove };
  if (!confirm(props)) setInline(true);
};`,
        },
      ],
    },
    {
      name: "ShComboDialog",
      client: "the dialog that reads a button combination",
      entry: ".",
      summary:
        "Asks for a combination: it reads the buttons pressed, in order, up to three by default, and reports when all of them are released. B pressed and released alone, or the cancel button, cancels. The buttons it reads do not reach the rest of the screen while it is open. With `parts`, it shows the parts the caller reads itself (the back buttons, for example) and reports when `complete` says the combination is whole; B alone, with no part shown, still cancels.",
      panels: [
        {
          surface: "modal",
          states: [{ label: "Asking for the combination", render: comboDialog }],
        },
      ],
      examples: [
        {
          title: "Ask for a button combination",
          code: `import { ShComboDialog } from "@shelveslabs/ui";

<ShComboDialog
  title="Press the new combination"
  hint="Hold up to three buttons, then let go."
  onDone={setCombo}
  onCancel={close}
  cancelLabel="Cancel"
/>;`,
        },
        {
          title: "Show parts the plugin reads itself",
          code: `<ShComboDialog
  title="Press the new combination"
  parts={held}
  complete={released}
  onDone={setCombo}
  onCancel={close}
  cancelLabel="Cancel"
/>;`,
        },
      ],
    },
    {
      name: "ShSteps",
      entry: ".",
      summary:
        "The stages of a flow in order: the done ones with a check, the current one in bold white, the others gray, joined by a line. The list marks the current one for assistive technology and is never a focus stop.",
      panels: [
        {
          surface: "modal",
          states: [
            {
              label: "At the start",
              render: () => <ShSteps label="Progress" current={0} steps={STAGES} />,
            },
            {
              label: "In the middle",
              render: () => <ShSteps label="Progress" current={1} steps={STAGES} />,
            },
            {
              label: "At the end",
              render: () => <ShSteps label="Progress" current={2} steps={STAGES} />,
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show where the user is in a flow",
          code: `import { ShSteps } from "@shelveslabs/ui";

const stages = [
  { id: "choose", label: "Choose" },
  { id: "review", label: "Review" },
  { id: "done", label: "Done" },
];

<ShSteps label="Progress" current={1} steps={stages} />;`,
        },
      ],
    },
    {
      name: "ShDialogButtons",
      entry: ".",
      summary:
        "The foot of a dialog: cancel and the main action, wide and side by side. `busy` puts a loading ring and its text in the main button, and neither button does anything then; `destructive` draws the main one in the danger color; `confirmDisabled` keeps it on show and doing nothing.",
      panels: [
        {
          surface: "modal",
          states: [
            {
              label: "Cancel and confirm",
              render: () => (
                <ShDialogButtons
                  cancelLabel="Cancel"
                  confirmLabel="Export"
                  onCancel={noop}
                  onConfirm={noop}
                />
              ),
            },
            {
              label: "Busy",
              render: () => (
                <ShDialogButtons
                  cancelLabel="Cancel"
                  confirmLabel="Export"
                  busy="Exporting"
                  onCancel={noop}
                  onConfirm={noop}
                />
              ),
            },
            {
              label: "Nothing chosen yet",
              render: () => (
                <ShDialogButtons
                  cancelLabel="Back"
                  confirmLabel="Import"
                  confirmDisabled
                  onCancel={noop}
                  onConfirm={noop}
                />
              ),
            },
            {
              label: "Destructive",
              render: () => (
                <ShDialogButtons
                  cancelLabel="Keep"
                  confirmLabel="Delete"
                  destructive
                  onCancel={noop}
                  onConfirm={noop}
                />
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "End a dialog with its two buttons",
          code: `import { ShDialogButtons, ShModal } from "@shelveslabs/ui";

<ShModal
  title="Export"
  onCancel={close}
  actions={
    <ShDialogButtons
      cancelLabel="Cancel"
      confirmLabel="Export"
      busy={saving ? "Exporting" : undefined}
      onCancel={close}
      onConfirm={save}
    />
  }
/>;`,
        },
      ],
    },
    {
      name: "ShFolderRow",
      entry: ".",
      summary:
        "A folder's path in small dim text, broken anywhere to fit, beside the button that changes it.",
      panels: [
        {
          surface: "modal",
          states: [
            {
              label: "Path and browse",
              render: () => (
                <ShFolderRow path="/home/deck/Documents/Backups">
                  <ShButton onActivate={noop}>Browse</ShButton>
                </ShFolderRow>
              ),
            },
          ],
        },
      ],
      examples: [
        {
          title: "Show where a file goes",
          code: `import { ShButton, ShFolderRow } from "@shelveslabs/ui";

<ShFolderRow path={folder}>
  <ShButton onActivate={browse}>Browse</ShButton>
</ShFolderRow>;`,
        },
      ],
    },
  ],
};
