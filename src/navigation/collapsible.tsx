import { useId, useState } from "react";
import type { ReactNode } from "react";
import { ShFocusable } from "../focus";
import { ShCount } from "../controls";
import { cx } from "../kernel";

/** Props of {@link ShCollapsible}. */
export interface ShCollapsibleProps {
  /** The header text. */
  title: ReactNode;
  /** Drawn before the title. */
  icon?: ReactNode;
  /** Item count shown next to the chevron, open or closed. */
  count?: number | string;
  /** Shows the count only while the section is closed. */
  countOnlyClosed?: boolean;
  /** Accessible text for the count ("4 plugins"). */
  countLabel?: string;
  /** Controlled state; leave undefined for an uncontrolled section. */
  open?: boolean;
  /** Initial state of an uncontrolled section; open by default. */
  defaultOpen?: boolean;
  /** Called with the new state each time the header is activated. */
  onToggle?: (open: boolean) => void;
  /** `flat`: QAM/sidecar look. `box`: bordered box with card rows (settings pages). */
  variant?: "flat" | "box";
  /** Tags or hints after the title (e.g. an ADVANCED tag), inside the toggle. */
  extra?: ReactNode;
  /** Focus targets after the header (refresh, reset), each a stop of its own beside the toggle. */
  after?: ReactNode;
  /** A ✓ or ✗ before the chevron, inside the toggle, for what the section holds; it needs
   *  `statusLabel`, which names it to assistive technology. */
  status?: "ok" | "danger";
  /** Assistive-technology name of the `status` mark. */
  statusLabel?: string;
  /** The content, drawn only while the section is open. */
  children?: ReactNode;
  /** Small text after the content, as a section's note. */
  note?: ReactNode;
  /** Extra class on the section. */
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

function StatusMark(p: { status: "ok" | "danger"; label?: string }) {
  return (
    <span className="sh-collapsible__status" data-sh-state={p.status}>
      <span aria-hidden="true">{p.status === "ok" ? "✓" : "✗"}</span>
      {p.label ? <span className="sh-sr-only">{p.label}</span> : null}
    </span>
  );
}

const countShown = (p: ShCollapsibleProps, open: boolean) =>
  p.count != null && !(p.countOnlyClosed && open);

function ToggleParts(p: ShCollapsibleProps & { isOpen: boolean }) {
  return (
    <>
      {p.icon ? <span className="sh-row__icon">{p.icon}</span> : null}
      <span className="sh-collapsible__title">
        <span>{p.title}</span>
        {p.extra}
      </span>
      {countShown(p, p.isOpen) ? (
        <ShCount value={p.count as number | string} label={p.countLabel} />
      ) : null}
      {p.status ? <StatusMark status={p.status} label={p.statusLabel} /> : null}
      <span className="sh-collapsible__chevron" aria-hidden="true">
        {p.isOpen ? "▲" : "▼"}
      </span>
    </>
  );
}

function Content(p: { id: string; note?: ReactNode; children?: ReactNode }) {
  return (
    <div className="sh-collapsible__content" id={p.id}>
      {p.children}
      {p.note ? <p className="sh-collapsible__note">{p.note}</p> : null}
    </div>
  );
}

/**
 * A section with a focusable header (icon, count, status, ▲/▼); the content unmounts while
 * closed.
 *
 * @example
 * ```tsx
 * <ShCollapsible title="Behavior" count={2} defaultOpen={false} note="Kept on this device.">
 *   <ShToggleRow label="Enable" checked={on} onChange={setOn} />
 * </ShCollapsible>
 * ```
 */
export function ShCollapsible(p: ShCollapsibleProps) {
  const [open, toggle] = useOpenState(p);
  const contentId = useId();
  const toggleParts = <ToggleParts {...p} isOpen={open} />;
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
        <Content id={contentId} note={p.note}>
          {p.children}
        </Content>
      ) : null}
    </section>
  );
}
