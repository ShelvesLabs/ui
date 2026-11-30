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
  /** Shows the count only while the section is closed. */
  countOnlyClosed?: boolean;
  /** Accessible text for the count ("4 plugins"). */
  countLabel?: string;
  /** Controlled state; leave undefined for an uncontrolled section. */
  open?: boolean;
  defaultOpen?: boolean;
  onToggle?: (open: boolean) => void;
  /** `flat`: QAM/sidecar look. `box`: bordered box with card rows (settings pages). */
  variant?: "flat" | "box";
  /** Tags or hints after the title (e.g. an ADVANCED tag), inside the toggle. */
  extra?: ReactNode;
  /** Focus targets after the header (refresh, reset), each a stop of its own beside the toggle. */
  after?: ReactNode;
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
  const showCount = p.count != null && !(p.countOnlyClosed && open);
  const toggleParts = (
    <>
      {p.icon ? <span className="sh-row__icon">{p.icon}</span> : null}
      <span className="sh-collapsible__title">
        <span>{p.title}</span>
        {p.extra}
      </span>
      {showCount ? <ShCount value={p.count as number | string} label={p.countLabel} /> : null}
      <span className="sh-collapsible__chevron" aria-hidden="true">
        {open ? "▲" : "▼"}
      </span>
    </>
  );
  const toggleProps = { onActivate: toggle, "aria-expanded": open, "aria-controls": contentId };
  return (
    <section
      className={cx("sh-collapsible", p.variant === "box" && "sh-collapsible--box", p.className)}
      data-sh-open={open ? "true" : "false"}
    >
      {p.after ? (
        <ShFocusable className="sh-collapsible__header" flow="horizontal" focusWithin>
          <ShFocusable className="sh-collapsible__main" {...toggleProps}>
            {toggleParts}
          </ShFocusable>
          <span className="sh-collapsible__after">{p.after}</span>
        </ShFocusable>
      ) : (
        <ShFocusable className="sh-collapsible__header" {...toggleProps}>
          {toggleParts}
        </ShFocusable>
      )}
      {open ? (
        <div className="sh-collapsible__content" id={contentId}>
          {p.children}
        </div>
      ) : null}
    </section>
  );
}
