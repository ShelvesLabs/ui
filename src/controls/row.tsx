import type { ReactNode } from "react";
import { cx } from "../kernel";
import type { ShState } from "../kernel";
import { ShFocusable } from "../focus";
import type { ShDirection } from "../focus";
import { ShIndent, useShIndent } from "../provider";
import { ShIcon } from "../icons";

export interface ShRowProps {
  label: ReactNode;
  /** Short line under the label. */
  description?: ReactNode;
  icon?: ReactNode;
  /** Right-side control inside the activatable area (switch, value, chevron). */
  control?: ReactNode;
  /** Separate focus targets after the row (eye button, reorder buttons). */
  after?: ReactNode;
  /** Nesting level; defaults to the level set by a parent toggle row. */
  indent?: number;
  dim?: boolean;
  disabled?: boolean;
  selected?: boolean;
  /** Focusable without an action (read-only rows in long lists). */
  focusable?: boolean;
  onActivate?: () => void;
  onSecondary?: () => void;
  onOptions?: () => void;
  secondaryLabel?: string;
  optionsLabel?: string;
  onDirection?: (dir: ShDirection) => boolean;
  role?: string;
  ariaChecked?: boolean;
  ariaLabel?: string;
  /** For rows that open a picker. */
  ariaHasPopup?: "listbox" | "menu" | "dialog";
  ariaExpanded?: boolean;
  state?: ShState;
  className?: string;
  children?: ReactNode;
}

function rowAttributes(p: ShRowProps, level: number) {
  return {
    "data-sh-indent": level > 0 ? String(Math.min(level, 3)) : undefined,
    "data-sh-dim": p.dim ? "true" : undefined,
    "data-sh-selected": p.selected ? "true" : undefined,
    "data-sh-state": p.state,
  };
}

function RowBody(p: ShRowProps) {
  return (
    <>
      {p.icon ? <span className="sh-row__icon">{p.icon}</span> : null}
      <span className="sh-row__text">
        <span className="sh-row__label">{p.label}</span>
        {p.description ? <span className="sh-row__desc">{p.description}</span> : null}
      </span>
      {p.control ? <span className="sh-row__control">{p.control}</span> : null}
      {p.children}
    </>
  );
}

function activationProps(p: ShRowProps) {
  return {
    onActivate: p.onActivate,
    onSecondary: p.onSecondary,
    onOptions: p.onOptions,
    secondaryLabel: p.secondaryLabel,
    optionsLabel: p.optionsLabel,
    onDirection: p.onDirection,
    focusable: p.focusable,
    disabled: p.disabled,
    role: p.role,
    "aria-checked": p.ariaChecked,
    "aria-label": p.ariaLabel,
    "aria-haspopup": p.ariaHasPopup,
    "aria-expanded": p.ariaHasPopup ? Boolean(p.ariaExpanded) : undefined,
  };
}

/** Base list row: icon, label, short description, right control, optional trailing buttons. */
export function ShRow(p: ShRowProps) {
  const inherited = useShIndent();
  const level = p.indent ?? inherited;
  const className = cx("sh-row", p.className);
  if (!p.after) {
    return (
      <ShFocusable className={className} {...rowAttributes(p, level)} {...activationProps(p)}>
        <RowBody {...p} />
      </ShFocusable>
    );
  }
  return (
    <ShFocusable className={className} flow="horizontal" focusWithin {...rowAttributes(p, level)}>
      <ShFocusable className="sh-row__main" {...activationProps(p)}>
        <RowBody {...p} />
      </ShFocusable>
      <span className="sh-row__after">{p.after}</span>
    </ShFocusable>
  );
}

/** The visual switch only; the row carries the state (`role="switch"`, `aria-checked`). */
export function ShSwitch(props: { checked: boolean }) {
  return (
    <span className="sh-switch" data-sh-on={props.checked ? "true" : "false"} aria-hidden="true" />
  );
}

export interface ShToggleRowProps
  extends Omit<ShRowProps, "control" | "onActivate" | "role" | "ariaChecked" | "children"> {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Child rows, shown one level deeper and only while this toggle is on. */
  children?: ReactNode;
}

/** A row announced as a switch; its children show one level deeper while it is on. */
export function ShToggleRow(props: ShToggleRowProps) {
  const { checked, onChange, children, ...row } = props;
  const inherited = useShIndent();
  const level = row.indent ?? inherited;
  const showChildren = checked && children != null;
  return (
    <>
      <ShRow
        {...row}
        indent={level}
        role="switch"
        ariaChecked={checked}
        control={<ShSwitch checked={checked} />}
        onActivate={() => onChange(!checked)}
      />
      {showChildren ? (
        <div className="sh-row-children" role="group">
          <ShIndent level={level + 1}>{children}</ShIndent>
        </div>
      ) : null}
    </>
  );
}

export interface ShValueRowProps extends Omit<ShRowProps, "control"> {
  value: ReactNode;
  /** In a box with an arrow (opens a list); otherwise plain text. */
  pill?: boolean;
  /** Monospaced value (status readouts). */
  mono?: boolean;
}

/** The value of a row that opens a list, in the client's dropdown box with its arrow. */
export function ValueBox(props: { children: ReactNode }) {
  return (
    <span className="sh-pill">
      {props.children}
      <ShIcon name="chevron" className="sh-pill__caret" />
    </span>
  );
}

export function ShValueRow(props: ShValueRowProps) {
  const { value, pill, mono, ...row } = props;
  const control = pill ? (
    <ValueBox>{value}</ValueBox>
  ) : (
    <span className={mono ? "sh-mono" : undefined}>{value}</span>
  );
  return <ShRow {...row} control={control} />;
}

export interface ShNavRowProps extends Omit<ShRowProps, "control"> {
  /** Short text before the chevron ("2 on", "off"). */
  meta?: ReactNode;
}

export function ShNavRow(props: ShNavRowProps) {
  const { meta, ...row } = props;
  const control = (
    <>
      {meta != null ? <span className="sh-row__meta">{meta}</span> : null}
      <ShIcon name="chevron" className="sh-chevron" />
    </>
  );
  return <ShRow {...row} control={control} />;
}
