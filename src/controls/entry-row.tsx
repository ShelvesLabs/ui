import type { ReactNode } from "react";
import { ShCircleButton } from "./actions";
import { ShMarkedIcon } from "./marked-icon";
import type { ShIconMark } from "./marked-icon";
import { ShRow } from "./row";
import { ShIcon } from "../icons";

/** Props of {@link ShEntryRow}. */
export interface ShEntryRowProps {
  /** The icon drawn on the tile. */
  icon: ReactNode;
  /** Icon tile background (CSS color). */
  iconBg?: string;
  /** The entry's name. */
  name: ReactNode;
  /** A version or a state in words ("3.5.0", "update ready"). */
  subtitle?: ReactNode;
  /** A mark on the icon tile; without one the row shows no sign of state. */
  mark?: ShIconMark;
  /** A shown-or-hidden switch as an eye: whether the entry is shown, and the button's name. */
  toggle?: { on: boolean; label: string };
  /** Runs when the eye is pressed; the eye shows only with `toggle`. */
  onToggle?: () => void;
  /** A on the row. */
  onOpen: () => void;
  /** Marks the row as the one whose page is open. */
  selected?: boolean;
}

/** An entry that opens: its icon tile and mark, name, subtitle, the eye when it can be shown or hidden, and
 *  the chevron. Other actions on the entry belong on its page. */
export function ShEntryRow(p: ShEntryRowProps) {
  const icon = <ShMarkedIcon icon={p.icon} size="tile" background={p.iconBg} mark={p.mark} />;
  const after = (
    <>
      {p.toggle ? (
        <ShCircleButton
          icon={<ShIcon name={p.toggle.on ? "eye" : "eye-off"} />}
          label={p.toggle.label}
          pressed={p.toggle.on}
          onActivate={() => p.onToggle?.()}
        />
      ) : null}
      <ShIcon name="chevron" className="sh-chevron" />
    </>
  );
  return (
    <ShRow
      className="sh-entry-row"
      icon={icon}
      label={p.name}
      description={p.subtitle}
      after={after}
      selected={p.selected}
      onActivate={p.onOpen}
    />
  );
}
