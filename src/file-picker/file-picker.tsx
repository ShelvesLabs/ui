import { useId, useState } from "react";
import type { ReactNode } from "react";
import { ShButton, ShButtonSet, ShChip, ShRow, ShTextField } from "../controls";
import { ShSpinner } from "../feedback";
import { ShFocusable } from "../focus";
import { ShIcon } from "../icons";

/** One entry of the folder on show. */
export interface ShFileEntry {
  /** The name drawn on the row, and the one a save compares with the name asked. */
  name: string;
  /** What `onOpen` or `onChoose` receives for this entry. */
  path: string;
  /** A folder is entered on activation; anything else is a file. */
  folder: boolean;
  /** A short line under the name, such as the size or the date, in the caller's words. */
  detail?: ReactNode;
}

/** A place the picker offers above the list, such as the home folder or a card. */
export interface ShFilePlace {
  /** What `onOpen` receives; the place is marked while it is the folder on show. */
  path: string;
  /** The place's name on its button ("Home", "microSD card"). */
  label: ReactNode;
}

/** What the picker is for: a file to open, a name to save under, or a folder. */
export type ShFilePickerMode = "open" | "save" | "folder";

/** The texts of a file picker; the library has none of its own. */
export interface ShFilePickerTexts {
  /** The name of the places above the list ("Places"). */
  places: string;
  /** The entry that goes to the folder above ("Up"). */
  up: string;
  /** Said while the folder is read. */
  loading: string;
  /** Said when the folder holds nothing to show. */
  empty: string;
  /** Said when the folder could not be read and no message came with it. */
  failed: string;
  /** Said under a list that holds fewer entries than the folder. */
  truncated?: string;
  /** The label of the name field, for a save. */
  name?: string;
  /** The main button: "Save", "Choose this folder". An open has none, as a file is chosen on its row. */
  choose: string;
  /** The button that closes the picker without a choice ("Cancel"). */
  cancel: string;
  /** The question asked before a save replaces a file of the same name. */
  replace?: (name: string) => ReactNode;
  /** The button that replaces it. */
  replaceConfirm?: string;
}

/** Props of {@link ShFilePicker}. */
export interface ShFilePickerProps {
  /** Whether it opens a file, saves one under a name, or picks a folder. */
  mode: ShFilePickerMode;
  /** The folder on show, written as the caller wants it read. */
  path: string;
  /** The folder above, for the up entry, the empty path included; `null` or none at the top. */
  parent?: string | null;
  /** Folders to reach in one press, shown above the list. */
  places?: ReadonlyArray<ShFilePlace>;
  /** In the order to show; an open lists only the files `accept` takes, a folder pick no file. */
  entries: ReadonlyArray<ShFileEntry>;
  /** The endings an open takes (".json"), case ignored; every file without it. */
  accept?: ReadonlyArray<string>;
  /** A failed folder keeps its entries on show, with the failure said under them. */
  status?: "ready" | "loading" | "failed";
  /** Why the folder could not be read, in the caller's words. */
  message?: ReactNode;
  /** The folder held more entries than `entries`. */
  truncated?: boolean;
  /** Whether a folder pick may choose the folder on show; by default any but the empty path. */
  choosable?: boolean;
  /** The name a save writes; a file's row puts its name here. */
  name?: string;
  /** Gets the name as the user types it or picks a file's row. */
  onNameChange?: (name: string) => void;
  /** Why the name cannot be used; the main button stays off while it is set. */
  nameError?: ReactNode;
  /** A folder to show: an entry, the up entry or a place. */
  onOpen: (path: string) => void;
  /** The file chosen by an open, or the folder on show for a folder pick. */
  onChoose?: (path: string) => void;
  /** The name a save confirmed, asked again first when a file of the folder has it. */
  onSave?: (name: string) => void;
  /** Its cancel button: closes the picker without a choice. */
  onCancel: () => void;
  /** Every text the picker shows, in the caller's language. */
  texts: ShFilePickerTexts;
}

const endsWithAny = (name: string, endings: ReadonlyArray<string>) =>
  endings.some((ending) => name.toLowerCase().endsWith(ending.toLowerCase()));

function shownEntries(p: ShFilePickerProps): ReadonlyArray<ShFileEntry> {
  if (p.mode === "folder") return p.entries.filter((e) => e.folder);
  const { accept } = p;
  if (p.mode === "save" || !accept?.length) return p.entries;
  return p.entries.filter((e) => e.folder || endsWithAny(e.name, accept));
}

function Places(p: {
  places: ReadonlyArray<ShFilePlace>;
  path: string;
  label: string;
  open: (path: string) => void;
}) {
  return (
    <ShFocusable
      className="sh-file-picker__places"
      flow="horizontal"
      role="group"
      aria-label={p.label}
    >
      {p.places.map((place) => (
        <ShChip
          key={place.path}
          label={place.label}
          selected={place.path === p.path}
          onActivate={() => p.open(place.path)}
        />
      ))}
    </ShFocusable>
  );
}

function EntryRow(p: {
  entry: ShFileEntry;
  first: boolean;
  activate: (entry: ShFileEntry) => void;
}) {
  const { entry } = p;
  return (
    <ShRow
      label={entry.name}
      description={entry.detail}
      control={entry.folder ? <ShIcon name="chevron" /> : undefined}
      autoFocus={p.first}
      onActivate={() => p.activate(entry)}
    />
  );
}

function Line(p: { children: ReactNode; busy?: boolean }) {
  return (
    <div className="sh-file-picker__line" role="status">
      {p.busy ? <ShSpinner size="sm" /> : null}
      {p.children}
    </div>
  );
}

function cutLine(picker: ShFilePickerProps): ReactNode {
  return picker.truncated ? picker.texts.truncated : undefined;
}

function StatusLine(p: { picker: ShFilePickerProps; count: number }) {
  const { picker } = p;
  const { texts } = picker;
  if (picker.status === "loading") return <Line busy>{texts.loading}</Line>;
  if (picker.status === "failed") return <Line>{picker.message ?? texts.failed}</Line>;
  const line = p.count === 0 ? texts.empty : cutLine(picker);
  return line ? <Line>{line}</Line> : null;
}

function UpRow(p: { picker: ShFilePickerProps; first: boolean }) {
  const { parent } = p.picker;
  // The empty path is a folder too, such as a top that lists the user's folders.
  if (typeof parent !== "string") return null;
  return (
    <ShRow
      label={p.picker.texts.up}
      icon={<ShIcon name="back" />}
      autoFocus={p.first}
      onActivate={() => p.picker.onOpen(parent)}
    />
  );
}

function Entries(p: { picker: ShFilePickerProps; activate: (entry: ShFileEntry) => void }) {
  const { picker } = p;
  const shown = shownEntries(picker);
  const focusRows = picker.mode !== "save";
  // Keyed by the folder, so the first row of each folder takes the focus as it shows. The rows
  // stay while another folder is read, so a read that fails leaves the focus where it was.
  return (
    <div key={picker.path} className="sh-file-picker__list">
      <UpRow picker={picker} first={focusRows && shown.length === 0} />
      {shown.map((entry, at) => (
        <EntryRow
          key={entry.path}
          entry={entry}
          first={focusRows && at === 0}
          activate={p.activate}
        />
      ))}
      <StatusLine picker={picker} count={shown.length} />
    </div>
  );
}

function NameField(p: { picker: ShFilePickerProps; submit: () => void }) {
  const id = useId();
  const { picker } = p;
  return (
    <>
      <ShTextField
        id={id}
        label={picker.texts.name ?? ""}
        value={picker.name ?? ""}
        onChange={(name) => picker.onNameChange?.(name)}
        onSubmit={p.submit}
      />
      {picker.nameError ? <div className="sh-file-picker__error">{picker.nameError}</div> : null}
    </>
  );
}

function Actions(p: { picker: ShFilePickerProps; main?: () => void; ready: boolean }) {
  const { picker } = p;
  return (
    <ShButtonSet fill>
      <ShButton shape="wide" onActivate={picker.onCancel} autoFocus={picker.mode === "open"}>
        {picker.texts.cancel}
      </ShButton>
      {p.main ? (
        <ShButton
          shape="wide"
          variant="primary"
          disabled={!p.ready}
          autoFocus={picker.mode === "save"}
          onActivate={p.main}
        >
          {picker.texts.choose}
        </ShButton>
      ) : null}
    </ShButtonSet>
  );
}

function ReplaceQuestion(p: { picker: ShFilePickerProps; name: string; back: () => void }) {
  const { texts } = p.picker;
  return (
    <ShFocusable className="sh-file-picker" onCancel={p.back}>
      <div className="sh-text-body">{texts.replace?.(p.name)}</div>
      <ShButtonSet fill>
        <ShButton shape="wide" autoFocus onActivate={p.back}>
          {texts.cancel}
        </ShButton>
        <ShButton shape="wide" variant="danger" onActivate={() => p.picker.onSave?.(p.name)}>
          {texts.replaceConfirm ?? texts.choose}
        </ShButton>
      </ShButtonSet>
    </ShFocusable>
  );
}

const takenBy = (entries: ReadonlyArray<ShFileEntry>, name: string) =>
  entries.some((e) => !e.folder && e.name === name);

function saveOrAsk(p: ShFilePickerProps, name: string, ask: (name: string) => void) {
  if (p.texts.replace && takenBy(p.entries, name)) ask(name);
  else p.onSave?.(name);
}

function useSave(p: ShFilePickerProps) {
  const [asking, setAsking] = useState<string | null>(null);
  const name = (p.name ?? "").trim();
  const ready = name !== "" && !p.nameError;
  const save = () => {
    if (ready) saveOrAsk(p, name, setAsking);
  };
  return { asking, back: () => setAsking(null), save, ready };
}

const choosable = (p: ShFilePickerProps) => p.choosable ?? p.path !== "";

function mainOf(p: ShFilePickerProps, save: () => void) {
  if (p.mode === "save") return save;
  if (p.mode === "folder" && choosable(p)) return () => p.onChoose?.(p.path);
  return undefined;
}

/**
 * A file picker drawn from what the caller gives it: the places, the folder on show and what it
 * holds, while it is read or when it failed, and for a save the name and why it cannot be used.
 * It reads no disk and asks no host; each choice goes back through the caller's actions. A save
 * asks before it replaces a file of the same name. A folder pick chooses no folder at the empty
 * path, which a caller may use for a top that lists the user's folders.
 *
 * @example
 * const folder = useShFolderListing(start, list);
 * <ShFilePicker mode="open" accept={[".json"]} {...folder} onChoose={done} onCancel={close} texts={texts} />
 */
export function ShFilePicker(p: ShFilePickerProps) {
  const save = useSave(p);
  if (save.asking !== null)
    return <ReplaceQuestion picker={p} name={save.asking} back={save.back} />;
  const activate = (entry: ShFileEntry) => {
    if (entry.folder) p.onOpen(entry.path);
    else if (p.mode === "save") p.onNameChange?.(entry.name);
    else p.onChoose?.(entry.path);
  };
  return (
    <div className="sh-file-picker">
      {p.places?.length ? (
        <Places places={p.places} path={p.path} label={p.texts.places} open={p.onOpen} />
      ) : null}
      <div className="sh-file-picker__path">{p.path}</div>
      <Entries picker={p} activate={activate} />
      {p.mode === "save" ? <NameField picker={p} submit={save.save} /> : null}
      <Actions
        picker={p}
        main={mainOf(p, save.save)}
        ready={p.mode === "save" ? save.ready : p.status !== "loading"}
      />
    </div>
  );
}
