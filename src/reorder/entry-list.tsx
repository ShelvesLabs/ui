import type { ReactNode } from "react";
import type { ShMenuAction } from "../choice";
import { ShCircleButton, ShMarkedIcon } from "../controls";
import type { ShIconMark } from "../controls";
import { ShIcon } from "../icons";
import { ShReorderList } from "./list";
import type { ShReorderTexts } from "./list";

/** One row of {@link ShEntryList}. */
export interface ShEntryListItem {
  /** Unique and stable; the list's callbacks receive it. */
  id: string;
  /** The icon drawn on the row's tile. */
  icon: ReactNode;
  /** Icon tile background (a color or a gradient). */
  iconBg?: string;
  /** The entry's name, also the row's label. */
  name: ReactNode;
  /** A version or a state in words. */
  subtitle?: ReactNode;
  /** A mark on the icon tile; without one the row shows no sign of state. */
  mark?: ShIconMark;
  /** A shown-or-hidden switch as an eye: whether the entry is shown, and the button's name. */
  toggle?: { on: boolean; label: string };
  /** The accessible name of a retry button before the eye, for an entry that failed. */
  retry?: string;
  /** Drawn selected, as while the entry's own page is open. */
  selected?: boolean;
}

/** The footer texts: the reorder list's, A on a row, and the menu button (≡), which also titles
 *  the menu. */
export interface ShEntryListTexts extends ShReorderTexts {
  /** Footer text of A on a row. */
  open: string;
  /** Name of the menu button (≡) and title of the row menu. */
  menu: string;
}

/** Props of {@link ShEntryList}. */
export interface ShEntryListProps {
  /** The rows in display order; the list never reorders them itself. */
  entries: ReadonlyArray<ShEntryListItem>;
  /** The footer and menu texts, in the user's language. */
  texts: ShEntryListTexts;
  /** A on a row, a tap or a click. */
  onOpen: (id: string) => void;
  /** Called with the id of the entry whose eye was pressed. */
  onToggle?: (id: string) => void;
  /** Called with the id of the entry whose retry button was pressed. */
  onRetry?: (id: string) => void;
  /** The new order of these rows, once per drop that changed it. */
  onReorder: (ids: string[]) => void;
  /** A row's menu entries; `grab` picks the row up as X does. Without it, ≡ does nothing. */
  menu?: (id: string, grab: () => void) => ReadonlyArray<ShMenuAction>;
  /** Accessible name of the list. */
  label?: string;
}

/**
 * Entries that A opens and X picks up to move: the reorder list in its X mode, each row with its
 * icon tile and its mark, name and subtitle, a retry for an entry that failed, the eye for one that
 * can be shown or hidden, and the chevron. ≡ opens the caller's entries for the focused row.
 */
export function ShEntryList(p: ShEntryListProps) {
  const { menu, onOpen, onToggle, onRetry } = p;
  return (
    <ShReorderList<ShEntryListItem>
      items={p.entries}
      getId={(entry) => entry.id}
      renderLabel={(entry) => entry.name}
      rowParts={(entry) => ({
        icon: (
          <ShMarkedIcon icon={entry.icon} size="tile" background={entry.iconBg} mark={entry.mark} />
        ),
        description: entry.subtitle,
        selected: entry.selected,
      })}
      renderActions={(entry) => (
        <>
          {entry.retry ? (
            <ShCircleButton
              icon={<ShIcon name="refresh" />}
              label={entry.retry}
              onActivate={() => onRetry?.(entry.id)}
            />
          ) : null}
          {entry.toggle ? (
            <ShCircleButton
              icon={<ShIcon name={entry.toggle.on ? "eye" : "eye-off"} />}
              label={entry.toggle.label}
              pressed={entry.toggle.on}
              onActivate={() => onToggle?.(entry.id)}
            />
          ) : null}
          <ShIcon name="chevron" className="sh-chevron" />
        </>
      )}
      onReorder={p.onReorder}
      texts={p.texts}
      grabButton="x"
      rowAction={(entry) => onOpen(entry.id)}
      rowActionText={p.texts.open}
      rowMenu={menu ? (entry, grab) => menu(entry.id, grab) : undefined}
      rowMenuText={p.texts.menu}
      label={p.label}
    />
  );
}
