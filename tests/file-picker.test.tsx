import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import * as library from "../src";
import * as entry from "../src/file-picker";
import { ShFilePicker, useShFolderListing } from "../src/file-picker";
import type { ShFilePickerProps, ShFolder } from "../src/file-picker";
import { click, render, withProvider } from "./helpers";

const TEXTS = {
  places: "Places",
  up: "Up",
  loading: "Reading…",
  empty: "An empty folder",
  failed: "Could not read",
  truncated: "Showing the first 2",
  name: "Name",
  choose: "Save",
  cancel: "Cancel",
  replace: (name: string) => `Replace ${name}?`,
  replaceConfirm: "Replace",
};

const ENTRIES = [
  { name: "Backups", path: "/home/Downloads/Backups", folder: true },
  { name: "shelves.JSON", path: "/home/Downloads/shelves.JSON", folder: false },
  { name: "notes.txt", path: "/home/Downloads/notes.txt", folder: false },
];

const base = (over: Partial<ShFilePickerProps> = {}): ShFilePickerProps => ({
  mode: "open",
  path: "/home/Downloads",
  parent: "/home",
  entries: ENTRIES,
  onOpen: vi.fn(),
  onChoose: vi.fn(),
  onSave: vi.fn(),
  onNameChange: vi.fn(),
  onCancel: vi.fn(),
  texts: TEXTS,
  ...over,
});

const draw = (props: ShFilePickerProps) => render(withProvider(<ShFilePicker {...props} />));
const labels = (root: HTMLElement) =>
  Array.from(root.querySelectorAll(".sh-row__label"), (el) => el.textContent);
const buttons = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>(".sh-btn"));
const rowNamed = (root: HTMLElement, name: string) =>
  Array.from(root.querySelectorAll(".sh-row")).find(
    (row) => row.querySelector(".sh-row__label")?.textContent === name,
  ) ?? null;

describe("File picker", () => {
  it("offers its pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual(["ShFilePicker", "useShFolderListing"]);
    expect("ShFilePicker" in library).toBe(false);
  });

  it("lists the folders and the files an open takes, and reports what is activated", () => {
    const props = base({ accept: [".json"] });
    const { container } = draw(props);
    expect(container.querySelector(".sh-file-picker__path")?.textContent).toBe("/home/Downloads");
    expect(labels(container)).toEqual(["Up", "Backups", "shelves.JSON"]);
    click(rowNamed(container, "Up"));
    click(rowNamed(container, "Backups"));
    expect(props.onOpen).toHaveBeenNthCalledWith(1, "/home");
    expect(props.onOpen).toHaveBeenNthCalledWith(2, "/home/Downloads/Backups");
    click(rowNamed(container, "shelves.JSON"));
    expect(props.onChoose).toHaveBeenCalledWith("/home/Downloads/shelves.JSON");
    expect(buttons(container).map((b) => b.textContent)).toEqual(["Cancel"]);
    click(buttons(container)[0]);
    expect(props.onCancel).toHaveBeenCalledTimes(1);
  });

  it("marks the place on show and opens another one", () => {
    const places = [
      { path: "/home", label: "Home" },
      { path: "/home/Downloads", label: "Downloads" },
    ];
    const props = base({ places });
    const { container } = draw(props);
    const chips = Array.from(container.querySelectorAll<HTMLElement>(".sh-chip"));
    expect(container.querySelector(".sh-file-picker__places")?.getAttribute("aria-label")).toBe(
      "Places",
    );
    expect(chips.map((c) => c.getAttribute("data-sh-selected"))).toEqual([null, "true"]);
    click(chips[0]);
    expect(props.onOpen).toHaveBeenCalledWith("/home");
  });

  it("lists no file for a folder and chooses the folder on show", () => {
    const props = base({ mode: "folder", texts: { ...TEXTS, choose: "Choose this folder" } });
    const { container } = draw(props);
    expect(labels(container)).toEqual(["Up", "Backups"]);
    click(buttons(container)[1]);
    expect(props.onChoose).toHaveBeenCalledWith("/home/Downloads");
  });

  it("says when the folder is read, empty, cut or failed", () => {
    const loading = draw(base({ mode: "folder", status: "loading" })).container;
    expect(labels(loading)).toEqual(["Up", "Backups"]);
    expect(loading.querySelector("[role='status']")?.textContent).toBe("Reading…");
    expect(buttons(loading)[1].getAttribute("aria-disabled")).toBe("true");
    const empty = draw(base({ entries: [], parent: null })).container;
    expect(empty.querySelector("[role='status']")?.textContent).toBe("An empty folder");
    const cut = draw(base({ truncated: true })).container;
    expect(cut.querySelector("[role='status']")?.textContent).toBe("Showing the first 2");
    const told = draw(base({ status: "failed", message: "No access" })).container;
    expect(told.querySelector("[role='status']")?.textContent).toBe("No access");
  });

  it("keeps the entries and the up entry of a folder that failed, and still chooses it", () => {
    const props = base({ mode: "folder", status: "failed" });
    const { container } = draw(props);
    expect(labels(container)).toEqual(["Up", "Backups"]);
    expect(container.querySelector("[role='status']")?.textContent).toBe("Could not read");
    click(rowNamed(container, "Up"));
    expect(props.onOpen).toHaveBeenCalledWith("/home");
    click(buttons(container)[1]);
    expect(props.onChoose).toHaveBeenCalledWith("/home/Downloads");
  });

  it("goes up to the empty path, and has no up entry without a parent", () => {
    const props = base({ parent: "" });
    const { container } = draw(props);
    click(rowNamed(container, "Up"));
    expect(props.onOpen).toHaveBeenCalledWith("");
    expect(labels(draw(base({ parent: null })).container)).not.toContain("Up");
    expect(labels(draw(base({ parent: undefined })).container)).not.toContain("Up");
  });

  it("chooses no folder at the empty path, or where the caller says it is not choosable", () => {
    const names = (over: Partial<ShFilePickerProps>) =>
      buttons(draw(base({ mode: "folder", ...over })).container).map((b) => b.textContent);
    expect(names({ path: "", parent: null })).toEqual(["Cancel"]);
    expect(names({ choosable: false })).toEqual(["Cancel"]);
    expect(names({ path: "", choosable: true })).toEqual(["Cancel", "Save"]);
  });

  it("saves a new name, fills the name from a file's row and does not save a refused name", () => {
    const props = base({ mode: "save", name: "export.json" });
    const view = draw(props);
    click(rowNamed(view.container, "notes.txt"));
    expect(props.onNameChange).toHaveBeenCalledWith("notes.txt");
    click(buttons(view.container)[1]);
    expect(props.onSave).toHaveBeenCalledWith("export.json");

    const refused = base({ mode: "save", name: "a/b", nameError: "No slashes" });
    const { container } = draw(refused);
    expect(container.querySelector(".sh-file-picker__error")?.textContent).toBe("No slashes");
    expect(buttons(container)[1].getAttribute("aria-disabled")).toBe("true");
    click(buttons(container)[1]);
    expect(refused.onSave).not.toHaveBeenCalled();
  });

  it("asks before a save replaces a file, and goes back on Cancel", () => {
    function Saving(p: { onSave: (name: string) => void }) {
      const [name, setName] = useState("notes.txt");
      return (
        <ShFilePicker
          {...base({ mode: "save" })}
          name={name}
          onNameChange={setName}
          onSave={p.onSave}
        />
      );
    }
    const onSave = vi.fn();
    const { container } = render(withProvider(<Saving onSave={onSave} />));
    click(buttons(container)[1]);
    expect(onSave).not.toHaveBeenCalled();
    expect(container.querySelector(".sh-text-body")?.textContent).toBe("Replace notes.txt?");
    click(buttons(container)[0]);
    expect(labels(container)).toContain("Backups");
    click(buttons(container)[1]);
    click(buttons(container).find((b) => b.textContent === "Replace") ?? null);
    expect(onSave).toHaveBeenCalledWith("notes.txt");
  });
});

describe("Folder listing", () => {
  const folder = (path: string, parent: string | null = null): ShFolder => ({
    path,
    parent,
    entries: [{ name: "a.json", path: `${path}/a.json`, folder: false }],
  });

  function Listing(p: { start: string; read: (path: string) => Promise<ShFolder | undefined> }) {
    const listing = useShFolderListing(p.start, p.read);
    return (
      <button
        data-status={listing.status}
        data-path={listing.path}
        onClick={() => listing.onOpen("/x")}
      >
        {listing.entries.length}
      </button>
    );
  }

  const settle = () => act(async () => undefined);

  it("reads the starting folder first, then the one opened, keeping the last on a failure", async () => {
    const read = vi.fn(async (path: string) => (path === "/x" ? undefined : folder(path, "/")));
    const { container } = render(<Listing start="/home/Downloads" read={read} />);
    const button = container.querySelector("button") as HTMLElement;
    expect(button.dataset.status).toBe("loading");
    await settle();
    expect(read).toHaveBeenCalledWith("/home/Downloads");
    expect([button.dataset.status, button.dataset.path, button.textContent]).toEqual([
      "ready",
      "/home/Downloads",
      "1",
    ]);
    click(button);
    await settle();
    expect([button.dataset.status, button.dataset.path]).toEqual(["failed", "/home/Downloads"]);
  });

  it("keeps the folder on show ready when a failure goes to the caller", async () => {
    const read = vi.fn(async (path: string) => (path === "/x" ? undefined : folder(path, "")));
    const onFail = vi.fn();
    function Told() {
      const listing = useShFolderListing("/home", read, onFail);
      return (
        <button
          data-status={listing.status}
          data-parent={listing.parent}
          data-choosable={listing.choosable}
          onClick={() => listing.onOpen("/x")}
        >
          {listing.entries.length}
        </button>
      );
    }
    const { container } = render(<Told />);
    const button = container.querySelector("button") as HTMLElement;
    await settle();
    click(button);
    await settle();
    expect(onFail).toHaveBeenCalledWith("/x");
    expect(button.dataset).toMatchObject({ status: "ready", parent: "", choosable: "true" });
    expect(button.textContent).toBe("1");
  });

  it("chooses nothing before a folder is read, nor at the empty path", async () => {
    const onFail = vi.fn();
    const choosable = async (read: (path: string) => Promise<ShFolder | undefined>) => {
      const given: boolean[] = [];
      function Choosing() {
        const listing = useShFolderListing("/home", read, onFail);
        given.push(listing.choosable);
        return <i data-status={listing.status} />;
      }
      const { container } = render(<Choosing />);
      await settle();
      return [container.querySelector("i")?.getAttribute("data-status"), given[given.length - 1]];
    };
    expect(await choosable(async () => undefined)).toEqual(["failed", false]);
    expect(onFail).toHaveBeenCalledWith("/home");
    expect(await choosable(async () => folder(""))).toEqual(["ready", false]);
    expect(await choosable(async (path) => folder(path))).toEqual(["ready", true]);
  });

  it("drives a folder pick that goes up to the user's folders and stays put on a failure", async () => {
    const top: ShFolder = {
      path: "",
      parent: null,
      entries: [{ name: "Documents", path: "/home/Documents", folder: true }],
    };
    const downloads: ShFolder = { ...folder("/home/Downloads", ""), entries: ENTRIES };
    const read = async (path: string) => ({ "": top, "/home/Downloads": downloads })[path];
    const onFail = vi.fn();
    function Picking() {
      const listing = useShFolderListing("/home/Downloads", read, onFail);
      return (
        <ShFilePicker
          mode="folder"
          {...listing}
          onCancel={() => {}}
          texts={{ ...TEXTS, choose: "Choose" }}
        />
      );
    }
    const { container } = render(withProvider(<Picking />));
    await settle();
    click(rowNamed(container, "Backups"));
    await settle();
    expect(onFail).toHaveBeenCalledWith("/home/Downloads/Backups");
    expect(labels(container)).toEqual(["Up", "Backups"]);
    expect(container.querySelector("[role='status']")).toBeNull();
    expect(buttons(container).map((b) => b.textContent)).toEqual(["Cancel", "Choose"]);
    click(rowNamed(container, "Up"));
    await settle();
    expect(labels(container)).toEqual(["Documents"]);
    expect(buttons(container).map((b) => b.textContent)).toEqual(["Cancel"]);
  });

  it("counts only the latest read", async () => {
    const answers: Array<(found: ShFolder) => void> = [];
    const read = (_path: string) => new Promise<ShFolder>((done) => answers.push(done));
    const { container } = render(<Listing start="/a" read={read} />);
    const button = container.querySelector("button") as HTMLElement;
    click(button);
    answers[1](folder("/x"));
    answers[0](folder("/a"));
    await settle();
    expect(button.dataset.path).toBe("/x");
  });
});
