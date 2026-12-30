import type { ReactNode } from "react";

/** One step of the flow. */
export interface ShStep {
  /** Stable key of the step. */
  id: string;
  /** The step's name, shown beside its number. */
  label: ReactNode;
}

/** Props of {@link ShSteps}. */
export interface ShStepsProps {
  /** The steps in order. */
  steps: ReadonlyArray<ShStep>;
  /** Index of the current step; the ones before it are done. */
  current: number;
  /** Accessible name of the list ("Steps"). */
  label: string;
  /** In a page's header: the names keep their width, and the page's title shortens first. */
  whole?: boolean;
}

/** A flow's steps in order, the done ones checked and the current one marked; never a stop. */
export function ShSteps(p: ShStepsProps) {
  return (
    <ol className="sh-steps" aria-label={p.label} data-sh-whole={p.whole}>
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
