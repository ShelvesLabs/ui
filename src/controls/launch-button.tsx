import type { CSSProperties, ReactNode } from "react";
import { ShFocusable } from "../focus";
import { progressShare } from "../kernel";

/** Props of {@link ShLaunchButton}. */
export interface ShLaunchButtonProps {
  /** The caller's text, the percentage included while busy ("Downloading 45 %"). */
  label: ReactNode;
  /** Drawn before the label. */
  icon?: ReactNode;
  /** `play` in green, `install` and `update` in the accent, `busy` with its share filled; any
   *  other state is drawn as a plain button. */
  state?: "play" | "install" | "update" | "busy";
  /** While busy, the share done, from 0 to 100, drawn as a fill. */
  progress?: number;
  /** Still a focus stop, drawn faded, and runs nothing. */
  disabled?: boolean;
  /** A, click, Enter or Space. */
  onActivate: () => void;
}

/** A game's main button in the state the caller gives. */
export function ShLaunchButton(p: ShLaunchButtonProps) {
  const known = p.state === "busy" && typeof p.progress === "number";
  const style = known
    ? ({ "--sh-fill": `${progressShare(p.progress as number, 100)[1]}%` } as CSSProperties)
    : undefined;
  return (
    <ShFocusable
      as="button"
      className="sh-launch"
      data-sh-state={p.state}
      style={style}
      disabled={p.disabled}
      onActivate={p.onActivate}
    >
      {known ? <span className="sh-launch__fill" /> : null}
      {p.icon}
      <span className="sh-launch__label">{p.label}</span>
    </ShFocusable>
  );
}
