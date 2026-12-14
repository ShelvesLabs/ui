import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { cx } from "../kernel";
import { ShButton } from "./button";

/** A back button always comes with its accessible name. */
export type ShBackProps =
  | { onBack?: undefined; backLabel?: string }
  | { onBack: () => void; backLabel: string };

/** An icon button of a page header. */
export interface ShHeaderAction {
  /** Identifies the action; unique among the header's. */
  id: string;
  /** The icon the button shows. */
  icon: ReactNode;
  /** Accessible name and hint text (the button shows only the icon). */
  label: string;
  /** A, click, Enter or Space; not run while disabled or current. */
  onActivate: () => void;
  /** Counter inside the button (e.g. unread notifications). */
  count?: number;
  /** Still a focus stop, drawn faded, and runs nothing. */
  disabled?: boolean;
  /** Drawn in the accent at rest, as an update waiting. */
  highlight?: boolean;
  /** The page already open: faded, announced as current, and runs nothing. */
  current?: boolean;
}

/** Props of {@link ShCircleButton}. */
export interface ShCircleButtonProps {
  /** The only content; give `label` for its name. */
  icon: ReactNode;
  /** Accessible name and hint text. */
  label: string;
  /** A, click, Enter or Space; not run while disabled or current. */
  onActivate: () => void;
  /** Toggle buttons (eye): pressed state is announced and dims the icon when off. */
  pressed?: boolean;
  /** `sm`: rounded square in rows and cards. `lg`: round page-header button. */
  size?: "sm" | "lg";
  /** Draws a circle instead of a rounded square. */
  round?: boolean;
  /** `accent` fills it with the accent at rest, as an update waiting. */
  tone?: "default" | "danger" | "accent";
  /** Still a focus stop, drawn faded, and runs nothing. */
  disabled?: boolean;
  /** Stands for the page already open: faded, announced as current, and runs nothing. */
  current?: boolean;
}

/** Icon-only action used in item cards, plugin rows and page headers. */
export function ShCircleButton(p: ShCircleButtonProps) {
  return (
    <ShFocusable
      as="button"
      className="sh-circle-btn"
      data-sh-size={p.size === "lg" ? "lg" : undefined}
      data-sh-round={p.round ? "true" : undefined}
      data-sh-tone={p.tone && p.tone !== "default" ? p.tone : undefined}
      aria-current={p.current ? "page" : undefined}
      aria-label={p.label}
      aria-pressed={p.pressed}
      title={p.label}
      disabled={p.disabled}
      onActivate={p.current ? undefined : p.onActivate}
    >
      {p.icon}
    </ShFocusable>
  );
}

/** A horizontal D-pad group of header actions. */
export function ShActionGroup(p: {
  actions?: ReadonlyArray<ShHeaderAction>;
  variant: "square" | "round";
  className?: string;
}) {
  if (!p.actions || p.actions.length === 0) return null;
  return (
    <ShFocusable className={cx("sh-btn-group", p.className)} flow="horizontal">
      {p.actions.map((a) =>
        p.variant === "round" ? (
          <ShCircleButton
            key={a.id}
            icon={a.icon}
            label={a.label}
            onActivate={a.onActivate}
            size="lg"
            tone={a.highlight ? "accent" : undefined}
            current={a.current}
            disabled={a.disabled}
          />
        ) : (
          <ShButton
            key={a.id}
            icon={a.icon}
            ariaLabel={a.label}
            shape="square"
            variant={a.highlight ? "primary" : undefined}
            current={a.current}
            count={a.count}
            onActivate={a.onActivate}
            disabled={a.disabled}
          />
        ),
      )}
    </ShFocusable>
  );
}
