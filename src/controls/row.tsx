import type { ReactNode } from "react";
import { cx } from "../kernel";
import type { ShState } from "../kernel";
import { ShFocusable, useShFocusAtMount } from "../focus";
import type { ShDirection, ShPress } from "../focus";
import { ShIndent, callerContent, setOnly, textOrNone, useLent, useShIndent } from "../provider";
import { ShIcon } from "../icons";
import { ShButton } from "./button";
import { ShDot } from "./chip";

/** A button in place of a row's control: the row's only focus stop. */
export interface ShRowAction {
  /** The button's text. */
  label: ReactNode;
  /** Runs when the button is pressed. */
  onActivate: () => void;
  /** The button's look; `secondary` by default. @default "secondary" */
  variant?: "secondary" | "primary" | "danger";
  /** Still a focus stop, drawn faded, and runs nothing. */
  disabled?: boolean;
}

/** Props of {@link ShRow}, which the other rows take as well. */
export interface ShRowProps {
  /** The library's own piece, even where the host's port holds the client's. */
  own?: boolean;
  /** The row's title. */
  label: ReactNode;
  /** Short line under the label. */
  description?: ReactNode;
  /** Drawn before the label. */
  icon?: ReactNode;
  /** Right-side control inside the activatable area (switch, value, chevron). */
  control?: ReactNode;
  /** The control under the label, at the row's width. */
  controlBelow?: boolean;
  /** A button in place of the control, and the row's only focus stop: under the label in a Quick
   *  Access panel, at the row's end elsewhere. */
  action?: ShRowAction;
  /** Separate focus targets after the row (eye button, reorder buttons). */
  after?: ReactNode;
  /** The line under a row in a Quick Access panel: `thin` by default, `thick` or `none`; `top`
   *  draws it above the row instead, for one that closes a panel. */
  line?: "thin" | "thick" | "none" | "top";
  /** Nesting level; defaults to the level set by a parent toggle row. */
  indent?: number;
  /** Draws the row faded, as for something off, but still reachable. */
  dim?: boolean;
  /** Announced as disabled; the row runs nothing. */
  disabled?: boolean;
  /** Marks the row as the chosen one of a list. */
  selected?: boolean;
  /** Focusable without an action (read-only rows in long lists). */
  focusable?: boolean;
  /** A, click, Enter or Space on the row. */
  onActivate?: () => void;
  /** X on the row. */
  onSecondary?: () => void;
  /** Y on the row. */
  onOptions?: () => void;
  /** B or Escape on the activation target. */
  onCancel?: () => void;
  /** Every press on the activation target through the host, as `ShFocusable` takes it. */
  onPress?: (press: ShPress) => boolean;
  /** Footer hint for X. */
  secondaryLabel?: string;
  /** Footer hint for Y. */
  optionsLabel?: string;
  /** Footer text for A on the activation target. */
  okLabel?: string;
  /** The activation target, or the action's button, takes the focus once when it mounts. */
  autoFocus?: boolean;
  /** D-pad on the row; return true when handled, which stops focus from moving. */
  onDirection?: (dir: ShDirection) => boolean;
  /** ARIA role of the row, for a row that is a switch, a checkbox or a radio. */
  role?: string;
  /** Checked state announced with `role`. */
  ariaChecked?: boolean;
  /** Accessible name when the label is not plain text. */
  ariaLabel?: string;
  /** For rows that open a picker. */
  ariaHasPopup?: "listbox" | "menu" | "dialog";
  /** Whether what the row opens is open. */
  ariaExpanded?: boolean;
  /** A state drawn on the row: `ok`, `warning`, `danger`, `off` or `update`. */
  state?: ShState;
  /** Added to the row. */
  className?: string;
  /** Content under the row, inside its group. */
  children?: ReactNode;
}

function rowAttributes(p: ShRowProps, level: number) {
  return {
    "data-sh-indent": level > 0 ? String(Math.min(level, 3)) : undefined,
    "data-sh-dim": p.dim ? "true" : undefined,
    "data-sh-selected": p.selected ? "true" : undefined,
    "data-sh-state": p.state,
    "data-sh-line": p.line && p.line !== "thin" ? p.line : undefined,
    "data-sh-below": p.controlBelow ? "true" : undefined,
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

function activationProps(p: ShRowProps, focusRef: (element: HTMLElement | null) => void) {
  return {
    elementRef: p.autoFocus && !p.action ? focusRef : undefined,
    onActivate: p.onActivate,
    onSecondary: p.onSecondary,
    onOptions: p.onOptions,
    onCancel: p.onCancel,
    onPress: p.onPress,
    secondaryLabel: p.secondaryLabel,
    optionsLabel: p.optionsLabel,
    okLabel: p.okLabel,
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

export const thinLine = (line: ShRowProps["line"]): boolean =>
  line === undefined || line === "thin";

// Whether one of the client's rows can stand for the row: a text label and description, the line
// every row has, and nothing else set but `taken`.
export const plainRow = (p: Pick<ShRowProps, "label" | "description" | "line">, taken: string) =>
  typeof p.label === "string" &&
  textOrNone(p.description) &&
  thinLine(p.line) &&
  setOnly(p, `label description indent line ${taken}`);

// The client's labeled row holds no press of its own, so only a row without an action is lent.
const labeledProps = (p: ShRowProps) =>
  plainRow(p, "control")
    ? {
        label: p.label,
        description: p.description,
        children: p.control && callerContent(p.control),
      }
    : undefined;

/** Base list row: icon, label, short description, right control, optional trailing buttons. The
 *  client's labeled row when the host lends it and the row has no action. */
export function ShRow(p: ShRowProps) {
  return useLent("row", "controls.LabeledRow", labeledProps(p), <OwnRow {...p} />, p.indent);
}

// The library's own row.
export function OwnRow(p: ShRowProps & { focusWithin?: boolean }) {
  const inherited = useShIndent();
  const level = p.indent ?? inherited;
  const className = cx("sh-row", p.className);
  const focusRef = useShFocusAtMount(p.autoFocus);
  if (p.action) {
    const { action } = p;
    return (
      <ShFocusable
        className={className}
        data-sh-action="true"
        focusWithin
        {...rowAttributes(p, level)}
      >
        <RowBody {...p} control={undefined} />
        <span className="sh-row__action">
          <ShButton
            variant={action.variant}
            disabled={action.disabled || p.disabled}
            onActivate={action.onActivate}
            okLabel={p.okLabel}
            autoFocus={p.autoFocus}
          >
            {action.label}
          </ShButton>
        </span>
      </ShFocusable>
    );
  }
  if (!p.after) {
    return (
      <ShFocusable
        className={className}
        focusWithin={p.focusWithin}
        {...rowAttributes(p, level)}
        {...activationProps(p, focusRef)}
      >
        <RowBody {...p} />
      </ShFocusable>
    );
  }
  return (
    <ShFocusable className={className} flow="horizontal" focusWithin {...rowAttributes(p, level)}>
      <ShFocusable className="sh-row__main" {...activationProps(p, focusRef)}>
        <RowBody {...p} />
      </ShFocusable>
      <span className="sh-row__after">{p.after}</span>
    </ShFocusable>
  );
}

/** The visual switch only; the row carries the state (`role="switch"`, `aria-checked`). */
export function ShSwitch(props: {
  /** Draws the switch on. */
  checked: boolean;
}) {
  return (
    <span className="sh-switch" data-sh-on={props.checked ? "true" : "false"} aria-hidden="true" />
  );
}

/** Props of {@link ShToggleRow}. */
export interface ShToggleRowProps
  extends Omit<
    ShRowProps,
    "control" | "onActivate" | "role" | "ariaChecked" | "children" | "action"
  > {
  /** Whether the switch is on. */
  checked: boolean;
  /** Gets the next value when the row is activated. */
  onChange: (next: boolean) => void;
  /** Child rows, shown one level deeper and only while this toggle is on. */
  children?: ReactNode;
}

const toggleProps = (p: ShToggleRowProps) =>
  plainRow(p, "checked onChange disabled children")
    ? {
        label: p.label,
        description: p.description,
        checked: p.checked,
        disabled: p.disabled,
        onChange: p.onChange,
      }
    : undefined;

/** A row announced as a switch; its children show one level deeper while it is on. The client's
 *  toggle row when the host lends it. */
export function ShToggleRow(props: ShToggleRowProps) {
  const { checked, onChange, children, ...row } = props;
  const inherited = useShIndent();
  const level = row.indent ?? inherited;
  const showChildren = checked && children != null;
  const toggle = useLent(
    "switch",
    "controls.ToggleRow",
    toggleProps(props),
    <OwnRow
      {...row}
      indent={level}
      role="switch"
      ariaChecked={checked}
      control={<ShSwitch checked={checked} />}
      onActivate={() => onChange(!checked)}
    />,
    level,
  );
  return (
    <>
      {toggle}
      {showChildren ? (
        <div className="sh-row-children" role="group">
          <ShIndent level={level + 1}>{children}</ShIndent>
        </div>
      ) : null}
    </>
  );
}

/** The library's own tick box: the accent with a white tick while ticked. */
export function ShTickBox(props: {
  /** Draws the tick. */
  checked: boolean;
}) {
  return (
    <span className="sh-tick" data-sh-on={props.checked ? "true" : "false"} aria-hidden="true" />
  );
}

/** Props of {@link ShTickRow}. */
export interface ShTickRowProps
  extends Omit<
    ShRowProps,
    "control" | "onActivate" | "role" | "ariaChecked" | "children" | "action"
  > {
  /** Whether the box is ticked. */
  checked: boolean;
  /** Gets the next value when the row is activated. */
  onChange: (next: boolean) => void;
}

/** A row announced as a checkbox, for picking items of a list; an on/off setting is a toggle row. */
export function ShTickRow(props: ShTickRowProps) {
  const { checked, onChange, ...row } = props;
  return (
    <OwnRow
      {...row}
      role="checkbox"
      ariaChecked={checked}
      control={<ShTickBox checked={checked} />}
      onActivate={() => onChange(!checked)}
    />
  );
}

/** Props of {@link ShValueRow}. */
export interface ShValueRowProps extends Omit<ShRowProps, "control" | "action"> {
  /** The value shown at the row's end. */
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

/** A row that shows a value at its end, as plain text, monospaced or in a box with an arrow; the
 *  client's labeled row with the value in it when the host lends it and the row has no action. */
export function ShValueRow(props: ShValueRowProps) {
  const { value, pill, mono, ...row } = props;
  const control = pill ? (
    <ValueBox>{value}</ValueBox>
  ) : (
    <span className={cx("sh-row__value", mono && "sh-mono")}>{value}</span>
  );
  return <ShRow {...row} control={control} />;
}

/** Props of {@link ShNavRow}. */
export interface ShNavRowProps extends Omit<ShRowProps, "control" | "action"> {
  /** Short text before the chevron ("2 on", "off"). */
  meta?: ReactNode;
  /** The state of what the row opens, as a dot before the chevron; it needs `stateLabel`. */
  state?: ShState;
  /** What the dot says in words; the dot is drawn only with it. */
  stateLabel?: string;
}

/** A row that opens a page: a short text and a state before the chevron. */
export function ShNavRow(props: ShNavRowProps) {
  const { meta, stateLabel, ...row } = props;
  const control = (
    <>
      {meta != null ? <span className="sh-row__meta">{meta}</span> : null}
      {row.state && stateLabel ? <ShDot state={row.state} label={stateLabel} /> : null}
      <ShIcon name="chevron" className="sh-chevron" />
    </>
  );
  return <OwnRow {...row} control={control} />;
}
