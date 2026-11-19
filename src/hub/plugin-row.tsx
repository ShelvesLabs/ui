import type { CSSProperties, ReactNode } from "react";
import type { ShState } from "../kernel";
import { ShCircleButton, ShDot, ShRow } from "../controls";
import { ShIcon } from "../icons";

export interface ShPluginRowProps {
  icon: ReactNode;
  /** Icon tile background (CSS color). */
  iconBg?: string;
  name: ReactNode;
  /** Version or state in words ("3.5.0", "update ready"). */
  subtitle?: ReactNode;
  state: ShState;
  /** The health state in words, for assistive tech and the dot's hint. */
  stateLabel: string;
  /** Whether the plugin's own QAM tab is shown (the eye). */
  tabShown: boolean;
  onToggleTab: () => void;
  /** Accessible name of the eye button ("Show tab in QAM"). */
  tabLabel: string;
  /** Opens the plugin in the sidecar (A on the row, or the chevron). */
  onOpen: () => void;
  selected?: boolean;
}

/** A plugin in the hub tab: icon, name, state, health dot, the eye (its QAM tab) and the chevron.
 *  Other actions on the plugin belong on its page. */
export function ShPluginRow(p: ShPluginRowProps) {
  const icon = (
    <span
      className="sh-plugin-icon"
      style={p.iconBg ? ({ "--sh-icon-bg": p.iconBg } as CSSProperties) : undefined}
    >
      {p.icon}
    </span>
  );
  const after = (
    <>
      <ShCircleButton
        icon={<ShIcon name={p.tabShown ? "eye" : "eye-off"} />}
        label={p.tabLabel}
        pressed={p.tabShown}
        onActivate={p.onToggleTab}
      />
      <ShIcon name="chevron" className="sh-chevron" />
    </>
  );
  return (
    <ShRow
      className="sh-plugin-row"
      icon={icon}
      label={p.name}
      description={p.subtitle}
      control={<ShDot state={p.state} label={p.stateLabel} />}
      after={after}
      selected={p.selected}
      state={p.state}
      onActivate={p.onOpen}
    />
  );
}
