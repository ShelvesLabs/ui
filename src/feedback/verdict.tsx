import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import type { ShTagTone } from "../controls";

export interface ShVerdictProps {
  icon: ReactNode;
  /** The verdict in words ("Verified", "Full controller support"); always shown. */
  label: ReactNode;
  tone?: ShTagTone;
  detail?: ReactNode;
  /** Makes the verdict a focus stop that runs this, such as opening its explanation. */
  onActivate?: () => void;
}

/** An icon in a tone with a short verdict: a rating, a compatibility level, the input an item
 *  supports. The words say it, so the tone is never the only sign. */
export function ShVerdict(p: ShVerdictProps) {
  const content = (
    <>
      <span className="sh-verdict__icon" aria-hidden="true">
        {p.icon}
      </span>
      <span className="sh-verdict__text">
        <span className="sh-verdict__label">{p.label}</span>
        {p.detail ? <span className="sh-verdict__detail">{p.detail}</span> : null}
      </span>
    </>
  );
  const tone = p.tone ?? "neutral";
  return p.onActivate ? (
    <ShFocusable className="sh-verdict" data-sh-tone={tone} focusable onActivate={p.onActivate}>
      {content}
    </ShFocusable>
  ) : (
    <span className="sh-verdict" data-sh-tone={tone}>
      {content}
    </span>
  );
}
