import { useCallback, useEffect, useRef, useState } from "react";
import type { ShFileEntry } from "./file-picker";

/** One folder as the caller's reader gives it. */
export interface ShFolder {
  /** The folder, as the picker writes it and as the reader takes it back. */
  path: string;
  /** The folder above, the empty path included; `null` or none at the top. */
  parent?: string | null;
  /** What the folder holds, folders and files, in the order to show. */
  entries: ReadonlyArray<ShFileEntry>;
  /** The folder held more entries than were given. */
  truncated?: boolean;
}

type Status = "ready" | "loading" | "failed";

/** What {@link useShFolderListing} hands to a {@link ShFilePicker}. */
export interface ShFolderListing {
  /** The folder on show. */
  path: string;
  /** The folder above it, or `null` at the top. */
  parent: string | null;
  /** What the folder holds; empty while it is read or after a failure. */
  entries: ReadonlyArray<ShFileEntry>;
  /** The folder held more entries than were given. */
  truncated: boolean;
  /** Whether the folder is read, being read, or could not be read. */
  status: Status;
  /** False until a folder is read, and at the empty path. */
  choosable: boolean;
  /** Reads the folder at `path` and shows it. */
  onOpen: (path: string) => void;
}

/**
 * Holds the folder a {@link ShFilePicker} shows: it reads `start` first, then each folder the
 * picker opens, through the caller's `read`, which answers the folder or nothing when it cannot be
 * read. A failed folder keeps the one before on show, entries and up entry included, and goes to
 * `onFail`; without it, or while no folder has been read, the picker also says the failure under
 * the entries. Only the latest read counts.
 */
export function useShFolderListing(
  start: string,
  read: (path: string) => Promise<ShFolder | undefined>,
  onFail?: (path: string) => void,
): ShFolderListing {
  const [folder, setFolder] = useState<ShFolder | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const latest = useRef(0);
  const given = useRef({ read, onFail });
  useEffect(() => {
    given.current = { read, onFail };
  });
  const load = useCallback((path: string) => {
    const ask = ++latest.current;
    const settle = (found: ShFolder | undefined) => {
      const { onFail } = given.current;
      if (ask === latest.current) show(found, path, { setFolder, setStatus, onFail });
    };
    given.current.read(path).then(settle, () => settle(undefined));
  }, []);
  const onOpen = useCallback(
    (path: string) => {
      setStatus("loading");
      load(path);
    },
    [load],
  );
  useEffect(() => load(start), [load, start]);
  return { ...shownOf(folder, start), status: told(status, folder, onFail), onOpen };
}

interface Shown {
  setFolder: (folder: ShFolder) => void;
  setStatus: (status: Status) => void;
  onFail?: (path: string) => void;
}

function show(found: ShFolder | undefined, path: string, to: Shown): void {
  if (found) to.setFolder(found);
  else to.onFail?.(path);
  to.setStatus(found ? "ready" : "failed");
}

// A failure already told to `onFail` leaves a folder on show ready to use.
const told = (status: Status, folder: ShFolder | null, onFail?: (path: string) => void): Status =>
  status === "failed" && folder && onFail ? "ready" : status;

function shownOf(folder: ShFolder | null, start: string) {
  const path = folder?.path ?? start;
  return {
    path,
    parent: folder?.parent ?? null,
    entries: folder?.entries ?? [],
    truncated: folder?.truncated === true,
    choosable: folder !== null && path !== "",
  };
}
