import type { ReactNode } from "react";
import type { ShState } from "../kernel";
import { ShDot, ShNavRow } from "../controls";

export interface ShHubRowProps {
  /** Hub icon tile. */
  icon?: ReactNode;
  title: ReactNode;
  /** "Up to date · 4 plugins". */
  subtitle?: ReactNode;
  state: ShState;
  stateLabel: string;
  onActivate: () => void;
}

/** The ShelvesHub row at the foot of a plugin's QAM tab; render it only when hosted by the hub. */
export function ShHubRow(p: ShHubRowProps) {
  return (
    <ShNavRow
      className="sh-hub-row"
      icon={p.icon ? <span className="sh-plugin-icon">{p.icon}</span> : undefined}
      label={p.title}
      description={p.subtitle}
      meta={<ShDot state={p.state} label={p.stateLabel} />}
      state={p.state}
      onActivate={p.onActivate}
    />
  );
}
