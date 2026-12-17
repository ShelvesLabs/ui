import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";
import { ShBanner } from "./feedback";

/** Props of {@link ShSkeleton}. */
export interface ShSkeletonProps {
  /** `text` lines (the default), a `block` at a ratio, or a `row` with an icon and two lines. */
  shape?: "text" | "block" | "row";
  /** How many lines of text; 3 by default. @default 3 */
  lines?: number;
  /** Width over height of a block; 16:9 by default. */
  ratio?: number;
}

/** The place of content that is loading. Hidden from assistive technology: the section or the
 *  page around it says that it loads. */
export function ShSkeleton(p: ShSkeletonProps) {
  const shape = p.shape ?? "text";
  if (shape === "block")
    return (
      <span
        className="sh-skeleton sh-skeleton__part"
        data-sh-shape="block"
        style={{ aspectRatio: String(p.ratio ?? 16 / 9) }}
        aria-hidden="true"
      />
    );
  const lines = Array.from({ length: shape === "row" ? 2 : Math.max(1, p.lines ?? 3) }, (_, at) => (
    <span key={at} className="sh-skeleton__part sh-skeleton__line" />
  ));
  return (
    <span className="sh-skeleton" data-sh-shape={shape} aria-hidden="true">
      {shape === "row" ? <span className="sh-skeleton__part sh-skeleton__icon" /> : null}
      <span className="sh-skeleton__lines">{lines}</span>
    </span>
  );
}

/** Props of {@link ShErrorGuard}. */
export interface ShErrorGuardProps {
  /** What failed, for the warning box drawn in place of the children. */
  title: ReactNode;
  /** The warning box's text under the title. */
  body?: ReactNode;
  /** The retry button's text; without it the box has no button. */
  retryLabel?: ReactNode;
  /** Called once per failure. */
  onError?: (error: unknown) => void;
  /** The content to guard. */
  children?: ReactNode;
}

/** Draws its children, and a danger warning box in their place when one of them throws while
 *  drawing, so the failure stops here. */
export class ShErrorGuard extends Component<ShErrorGuardProps, { failed: boolean }> {
  /** Whether a child failed; the retry button clears it. */
  state = { failed: false };

  /** Switches to the warning box when a child throws. */
  static getDerivedStateFromError() {
    return { failed: true };
  }

  /** Hands the error to `onError`. */
  componentDidCatch(error: unknown, _info: ErrorInfo) {
    this.props.onError?.(error);
  }

  /** Draws the children, or the warning box after a failure. */
  render() {
    if (!this.state.failed) return this.props.children;
    const { retryLabel } = this.props;
    return (
      <ShBanner
        state="danger"
        title={this.props.title}
        action={
          retryLabel
            ? { label: retryLabel, onActivate: () => this.setState({ failed: false }) }
            : undefined
        }
      >
        {this.props.body}
      </ShBanner>
    );
  }
}
