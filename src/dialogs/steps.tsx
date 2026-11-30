import type { ReactNode } from "react";

export interface ShStep {
  id: string;
  label: ReactNode;
}

export interface ShStepsProps {
  steps: ReadonlyArray<ShStep>;
  /** Index of the current step; the ones before it are done. */
  current: number;
  /** Accessible name of the list ("Steps"). */
  label: string;
}

/** A flow's steps in order, the done ones checked and the current one marked; never a stop. */
export function ShSteps(p: ShStepsProps) {
  return (
    <ol className="sh-steps" aria-label={p.label}>
      {p.steps.map((step, at) => {
        const state = at < p.current ? "done" : at === p.current ? "current" : undefined;
        return (
          <li
            key={step.id}
            className="sh-steps__step"
            data-sh-step={state}
            aria-current={state === "current" ? "step" : undefined}
          >
            <span className="sh-steps__mark" aria-hidden="true">
              {state === "done" ? "✓" : at + 1}
            </span>
            <span className="sh-steps__label">{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
