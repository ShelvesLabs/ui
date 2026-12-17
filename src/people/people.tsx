import { useState } from "react";
import type { ReactNode } from "react";
import { ShActionGroup } from "../controls";
import type { ShHeaderAction } from "../controls";
import { ShFocusable } from "../focus";

/** `active` is in an activity the caller names, such as a game; `unknown` is drawn like no
 *  presence at all. A person who hides their presence is `offline` to everyone else. */
export type ShPresence = "online" | "active" | "away" | "offline" | "unknown";

/** Whether the person takes messages now, apart from their presence. */
export type ShAvailability = "available" | "do-not-disturb";

/** Props of {@link ShAvatar}. */
export interface ShAvatarProps {
  /** The person's name: the initials without an image, and the avatar's name. */
  name: string;
  /** The picture's address; the initials show when it is absent or fails to load. */
  src?: string;
  /** Draws an edge in the presence's tone; `offline` and `unknown` draw none. */
  presence?: ShPresence;
  /** `do-not-disturb` adds a mark on the picture's corner. */
  availability?: ShAvailability;
  /** The presence in words, added to the avatar's name ("Online"). */
  presenceText?: string;
  /** 32 px by default, 22, 40 or 64. */
  size?: "xs" | "sm" | "md" | "lg";
  /** Beside a name that says who it is: hidden from assistive technology. */
  decorative?: boolean;
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

const edged = (presence?: ShPresence) =>
  presence !== undefined && presence !== "offline" && presence !== "unknown";

function looks(p: ShAvatarProps) {
  return {
    "data-sh-size": p.size === "sm" ? undefined : p.size,
    "data-sh-presence": edged(p.presence) ? p.presence : undefined,
    "data-sh-availability": p.availability === "do-not-disturb" ? p.availability : undefined,
  };
}

function naming(p: ShAvatarProps) {
  if (p.decorative) return { "aria-hidden": true };
  return { role: "img", "aria-label": p.presenceText ? `${p.name}, ${p.presenceText}` : p.name };
}

/** A person's picture, or their initials, with the presence as an edge in its tone. */
export function ShAvatar(p: ShAvatarProps) {
  const [failed, setFailed] = useState<string | undefined>();
  const image = p.src && failed !== p.src ? p.src : undefined;
  return (
    <span className="sh-avatar" {...looks(p)} {...naming(p)}>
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
  /** Marks the avatar while the person asks not to be disturbed. */
  availability?: ShAvailability;
  /** The presence and availability in words, read by assistive technology with the name
   *  ("Online, do not disturb"); the tone alone says nothing to it. */
  presenceText?: string;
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

function PersonText(p: { person: ShPerson }) {
  const { person } = p;
  return (
    <span className="sh-person-row__text">
      <span className="sh-person-row__name">
        {person.name}
        {person.presenceText ? <span className="sh-sr-only">, {person.presenceText}</span> : null}
      </span>
      {person.status ? <span className="sh-person-row__status">{person.status}</span> : null}
    </span>
  );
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
      <ShAvatar
        name={person.name}
        src={person.avatar}
        presence={person.presence}
        availability={person.availability}
        decorative
      />
      <PersonText person={person} />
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
  /** Drawn before the title, such as the group's own picture. */
  icon?: ReactNode;
  /** At the header's end, such as a button that adds someone to the group. */
  after?: ReactNode;
  /** Shows the header alone, with the count at its end. */
  collapsed?: boolean;
}

/** Props of {@link ShPersonList}. */
export interface ShPersonListProps {
  /** The groups, in the order they are drawn. */
  groups: ReadonlyArray<ShPeopleGroup>;
  /** Draws each person's row; a plain row by default. */
  row?: (person: ShPerson) => ReactNode;
  /** Accessible name of the list. */
  label: string;
  /** A on a group's header, with the group's `id`; the headers are focus stops with it. */
  onToggle?: (id: string) => void;
  /** Footer text of A on a header. */
  toggleLabel?: string;
}

function HeadText(p: { g: ShPeopleGroup }) {
  return (
    <>
      {p.g.icon ? <span className="sh-person-list__icon">{p.g.icon}</span> : null}
      <span className="sh-person-list__title">{p.g.title}</span>
      <span className="sh-person-list__count">{p.g.people.length}</span>
    </>
  );
}

function GroupHead(p: { g: ShPeopleGroup; list: ShPersonListProps }) {
  const { g, list } = p;
  const toggle = list.onToggle;
  const text = toggle ? (
    <ShFocusable
      className="sh-person-list__toggle"
      aria-expanded={!g.collapsed}
      onActivate={() => toggle(g.id)}
      okLabel={list.toggleLabel}
    >
      <HeadText g={g} />
    </ShFocusable>
  ) : (
    <HeadText g={g} />
  );
  return (
    <ShFocusable className="sh-person-list__head" flow="horizontal">
      {text}
      {g.after ? <span className="sh-person-list__after">{g.after}</span> : null}
    </ShFocusable>
  );
}

function GroupPeople(p: { g: ShPeopleGroup; row?: (person: ShPerson) => ReactNode }) {
  const { g, row } = p;
  if (g.collapsed) return null;
  if (g.people.length === 0 && g.emptyText)
    return <span className="sh-person-list__empty">{g.emptyText}</span>;
  return g.people.map((person) =>
    row ? (
      <div key={person.id}>{row(person)}</div>
    ) : (
      <ShPersonRow key={person.id} person={person} />
    ),
  );
}

/** Groups of people in the caller's order, each under a header with its count. With `onToggle`,
 *  A on a header folds or unfolds its group. */
export function ShPersonList(p: ShPersonListProps) {
  return (
    <ShFocusable className="sh-person-list" role="list" aria-label={p.label} flow="vertical">
      {p.groups.map((g) => (
        <div
          key={g.id}
          className="sh-person-list__group"
          role="listitem"
          data-sh-collapsed={g.collapsed || undefined}
        >
          <GroupHead g={g} list={p} />
          <GroupPeople g={g} row={p.row} />
        </div>
      ))}
    </ShFocusable>
  );
}

/** Props of {@link ShPersonHeader}. */
export interface ShPersonHeaderProps {
  /** The person the header shows: the one a conversation is with, or the user. */
  person: ShPerson;
  /** Square icon buttons on the right. */
  actions?: ReadonlyArray<ShHeaderAction>;
  /** A on the person, such as a menu of the user's own presence; a plain part without it. */
  onActivate?: () => void;
  /** Footer text of A on the person. */
  okLabel?: string;
  /** Messages not read in the other conversations, drawn after the actions. */
  unread?: number;
  /** What the unread count means for assistive technology ("3 unread"). */
  unreadLabel?: string;
}

/** The head of a conversation or of the user's own column: the avatar, the name in its
 *  presence's tone, the status line and the actions, over a band in that tone. */
export function ShPersonHeader(p: ShPersonHeaderProps) {
  const { person } = p;
  return (
    <ShFocusable className="sh-person-header" data-sh-presence={person.presence} flow="horizontal">
      <ShFocusable
        className="sh-person-header__person"
        onActivate={p.onActivate}
        okLabel={p.okLabel}
      >
        <ShAvatar
          name={person.name}
          src={person.avatar}
          presence={person.presence}
          availability={person.availability}
          size="md"
          decorative
        />
        <PersonText person={person} />
      </ShFocusable>
      <ShActionGroup actions={p.actions} variant="square" />
      {p.unread ? (
        <span className="sh-person-header__unread" aria-label={p.unreadLabel}>
          {p.unread}
        </span>
      ) : null}
    </ShFocusable>
  );
}
