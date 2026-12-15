import { useCallback, useEffect, useRef, useState } from "react";
import type { ShFileEntry } from "./file-picker";

/** One folder as the caller's reader gives it. */
export interface ShFolder {
  /** The folder, as the picker writes it and as the reader takes it back. */
  path: string;
  /** The folder above; none at the top of a place. */
  parent?: string | null;
  entries: ReadonlyArray<ShFileEntry>;
  /** The folder held more entries than were given. */
  truncated?: boolean;
}

/** What {@link useShFolderListing} hands to a {@link ShFilePicker}. */
export interface ShFolderListing {
  path: string;
  parent: string | null;
  entries: ReadonlyArray<ShFileEntry>;
  truncated: boolean;
  status: "ready" | "loading" | "failed";
  onOpen: (path: string) => void;
}

/**
 * Holds the folder a {@link ShFilePicker} shows: it reads `start` first, then each folder the
 * picker opens, through the caller's `read`, which answers the folder or nothing when it cannot be
 * read. A failed folder keeps the one before on show. Only the latest read counts.
 */
export function useShFolderListing(
  start: string,
  read: (path: string) => Promise<ShFolder | undefined>,
): ShFolderListing {
  const [folder, setFolder] = useState<ShFolder>({ path: start, entries: [] });
  const [status, setStatus] = useState<ShFolderListing["status"]>("loading");
  const latest = useRef(0);
  const reader = useRef(read);
  useEffect(() => {
    reader.current = read;
  });
  const load = useCallback((path: string) => {
    const ask = ++latest.current;
    const settle = (found: ShFolder | undefined) => {
      if (ask === latest.current) show(found, setFolder, setStatus);
    };
    reader.current(path).then(settle, () => settle(undefined));
  }, []);
  const onOpen = useCallback(
    (path: string) => {
      setStatus("loading");
      load(path);
    },
    [load],
  );
  useEffect(() => load(start), [load, start]);
  return { ...shownOf(folder), status, onOpen };
}

function show(
  found: ShFolder | undefined,
  setFolder: (folder: ShFolder) => void,
  setStatus: (status: ShFolderListing["status"]) => void,
): void {
  if (found) setFolder(found);
  setStatus(found ? "ready" : "failed");
}

function shownOf(folder: ShFolder) {
  return {
    path: folder.path,
    parent: folder.parent ?? null,
    entries: folder.entries,
    truncated: folder.truncated === true,
  };
}
