import { useState } from "react";
import type { ReactNode } from "react";
import { ShFocusable } from "../focus";

/** `active` is in an activity the caller names, such as a game. */
export type ShPresence = "online" | "active" | "away" | "offline";

/** Props of {@link ShAvatar}. */
export interface ShAvatarProps {
  /** The person's name: the initials without an image, and the avatar's name. */
  name: string;
  /** The picture's address; the initials show when it is absent or fails to load. */
  src?: string;
  /** Draws an edge in the presence's tone; `offline` draws none. */
  presence?: ShPresence;
  /** The presence in words, added to the avatar's name ("Online"). */
  presenceText?: string;
  /** 32 px by default, 40 or 64. */
  size?: "sm" | "md" | "lg";
  /** Beside a name that says who it is: hidden from assistive technology. */
  decorative?: boolean;
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

/** A person's picture, or their initials, with the presence as an edge in its tone. */
export function ShAvatar(p: ShAvatarProps) {
  const [failed, setFailed] = useState<string | undefined>();
  const image = p.src && failed !== p.src ? p.src : undefined;
  const name = p.presenceText ? `${p.name}, ${p.presenceText}` : p.name;
  return (
    <span
      className="sh-avatar"
      data-sh-size={p.size && p.size !== "sm" ? p.size : undefined}
      data-sh-presence={p.presence && p.presence !== "offline" ? p.presence : undefined}
      role={p.decorative ? undefined : "img"}
      aria-label={p.decorative ? undefined : name}
      aria-hidden={p.decorative ? true : undefined}
    >
      {image ? (
        <img className="sh-avatar__img" src={image} alt="" onError={() => setFailed(image)} />
      ) : (
        <span className="sh-avatar__initials">{initials(p.name)}</span>
      )}
    </span>
  );
}

/** A person as the plugin knows them; the library keeps no people of its own. */
export interface ShPerson {
  /** Stable key of the person. */
  id: string;
  /** Display name; the avatar's initials come from it. */
  name: string;
  /** Address of the picture. */
  avatar?: string;
  /** The person's presence, which tones the name and the avatar's edge. */
  presence: ShPresence;
  /** The status line: the activity, or when they were last seen. */
  status?: ReactNode;
}

/** Props of {@link ShPersonRow}. */
export interface ShPersonRowProps {
  /** The person the row shows. */
  person: ShPerson;
  /** At the row's end, such as a count or a mark. */
  after?: ReactNode;
  /** Runs on A; the row is a plain stop without it. */
  onActivate?: () => void;
  /** Runs on the secondary button (X). */
  onSecondary?: () => void;
  /** Runs on the options button (Y). */
  onOptions?: () => void;
  /** Footer texts of the buttons that have an action. */
  okLabel?: string;
  /** Footer text of the secondary button. */
  secondaryLabel?: string;
  /** Footer text of the options button. */
  optionsLabel?: string;
}

/** One focus stop for a person: the avatar, the name in its presence's tone, the status line. */
export function ShPersonRow(p: ShPersonRowProps) {
  const { person } = p;
  return (
    <ShFocusable
      className="sh-person-row"
      data-sh-presence={person.presence}
      focusable
      onActivate={p.onActivate}
      onSecondary={p.onSecondary}
      onOptions={p.onOptions}
      okLabel={p.okLabel}
      secondaryLabel={p.secondaryLabel}
      optionsLabel={p.optionsLabel}
    >
      <ShAvatar name={person.name} src={person.avatar} presence={person.presence} decorative />
      <span className="sh-person-row__text">
        <span className="sh-person-row__name">{person.name}</span>
        {person.status ? <span className="sh-person-row__status">{person.status}</span> : null}
      </span>
      {p.after ? <span className="sh-person-row__after">{p.after}</span> : null}
    </ShFocusable>
  );
}

/** A titled group of people in a {@link ShPersonList}. */
export interface ShPeopleGroup {
  /** Stable key of the group. */
  id: string;
  /** Header text; the group's count follows it. */
  title: ReactNode;
  /** The people, in the order they are drawn. */
  people: ReadonlyArray<ShPerson>;
  /** Shown when the group has nobody; without it an empty group shows only its header. */
  emptyText?: ReactNode;
}

/** Props of {@link ShPersonList}. */
export interface ShPersonListProps {
  /** The groups, in the order they are drawn. */
  groups: ReadonlyArray<ShPeopleGroup>;
  /** Draws each person's row; a plain row by default. */
  row?: (person: ShPerson) => ReactNode;
  /** Accessible name of the list. */
  label: string;
}

/** Groups of people in the caller's order, each under a header with its count. */
export function ShPersonList(p: ShPersonListProps) {
  return (
    <ShFocusable className="sh-person-list" role="list" aria-label={p.label} flow="vertical">
      {p.groups.map((g) => (
        <div key={g.id} className="sh-person-list__group" role="listitem">
          <div className="sh-person-list__head">
            <span className="sh-person-list__title">{g.title}</span>
            <span className="sh-person-list__count">{g.people.length}</span>
          </div>
          {g.people.length === 0 && g.emptyText ? (
            <span className="sh-person-list__empty">{g.emptyText}</span>
          ) : null}
          {g.people.map((person) =>
            p.row ? (
              <div key={person.id}>{p.row(person)}</div>
            ) : (
              <ShPersonRow key={person.id} person={person} />
            ),
          )}
        </div>
      ))}
    </ShFocusable>
  );
}
