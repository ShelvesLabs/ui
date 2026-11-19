import { useId, useState } from "react";
import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShCount } from "../controls";
import { cx } from "../kernel";

export interface ShCollapsibleProps {
  title: ReactNode;
  icon?: ReactNode;
  /** Item count shown next to the chevron, open or closed. */
  count?: number | string;
  /** Accessible text for the count ("4 plugins"). */
  countLabel?: string;
  /** Controlled state; leave undefined for an uncontrolled section. */
  open?: boolean;
  defaultOpen?: boolean;
  onToggle?: (open: boolean) => void;
  /** `flat`: QAM/sidecar look. `box`: bordered box with card rows (settings pages). */
  variant?: "flat" | "box";
  /** Tags or hints after the title (e.g. an ADVANCED tag). */
  extra?: ReactNode;
  children?: ReactNode;
  className?: string;
}

function useOpenState(p: ShCollapsibleProps): [boolean, () => void] {
  const [inner, setInner] = useState(p.defaultOpen ?? true);
  const controlled = p.open !== undefined;
  const open = controlled ? Boolean(p.open) : inner;
  const toggle = () => {
    if (!controlled) setInner(!open);
    p.onToggle?.(!open);
  };
  return [open, toggle];
}

/** A section with a focusable header (icon, count, ▲/▼); the content unmounts while closed. */
export function ShCollapsible(p: ShCollapsibleProps) {
  const [open, toggle] = useOpenState(p);
  const contentId = useId();
  return (
    <section
      className={cx("sh-collapsible", p.variant === "box" && "sh-collapsible--box", p.className)}
      data-sh-open={open ? "true" : "false"}
    >
      <ShFocusable
        className="sh-collapsible__header"
        onActivate={toggle}
        aria-expanded={open}
        aria-controls={contentId}
      >
        {p.icon ? <span className="sh-row__icon">{p.icon}</span> : null}
        <span className="sh-collapsible__title">
          <span>{p.title}</span>
          {p.extra}
        </span>
        {p.count != null ? <ShCount value={p.count} label={p.countLabel} /> : null}
        <span className="sh-collapsible__chevron" aria-hidden="true">
          {open ? "▲" : "▼"}
        </span>
      </ShFocusable>
      {open ? (
        <div className="sh-collapsible__content" id={contentId}>
          {p.children}
        </div>
      ) : null}
    </section>
  );
}
