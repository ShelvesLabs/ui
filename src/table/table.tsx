import type { CSSProperties, ReactNode } from "react";
import { ShFocusable } from "../focus";

export interface ShTableColumn {
  key: string;
  label: ReactNode;
  /** The column's share of the width as a grid track ("2fr", "96px"); the columns share it evenly
   *  by default. */
  width?: string;
  /** `end` for numbers, which line up by their last digit. */
  align?: "end";
}

export interface ShTableRow {
  key: string;
  /** A cell per column key; a column without one stays empty. */
  cells: Readonly<Record<string, ReactNode>>;
}

export interface ShTableProps {
  /** The table's name ("Play time by game"). */
  label: string;
  columns: ReadonlyArray<ShTableColumn>;
  rows: ReadonlyArray<ShTableRow>;
  /** A with a row focused; without it the rows are read-only stops. */
  onActivate?: (key: string) => void;
  /** Shown in place of the rows while there are none. */
  empty?: ReactNode;
}

function Cells(p: { columns: ReadonlyArray<ShTableColumn>; role: string; of?: ShTableRow }) {
  return p.columns.map((column) => (
    <span key={column.key} className="sh-table__cell" role={p.role} data-sh-align={column.align}>
      {p.of ? p.of.cells[column.key] : column.label}
    </span>
  ));
}

/** A table of a few columns: a head row, then one focus stop per row that the D-pad moves along,
 *  its cells wrapping when they do not fit. */
export function ShTable(p: ShTableProps) {
  const style = {
    "--sh-table-cols": p.columns.map((c) => c.width ?? "minmax(0, 1fr)").join(" "),
  } as CSSProperties;
  const { onActivate } = p;
  return (
    <ShFocusable
      className="sh-table"
      role="table"
      aria-label={p.label}
      flow="vertical"
      style={style}
    >
      <div className="sh-table__head" role="row">
        <Cells columns={p.columns} role="columnheader" />
      </div>
      {p.rows.map((row) => (
        <ShFocusable
          key={row.key}
          className="sh-row sh-table__row"
          role="row"
          focusable
          onActivate={onActivate && (() => onActivate(row.key))}
        >
          <Cells columns={p.columns} role="cell" of={row} />
        </ShFocusable>
      ))}
      {p.rows.length === 0 && p.empty ? <p className="sh-table__empty">{p.empty}</p> : null}
    </ShFocusable>
  );
}
