import { useState } from "react";
import type { ReactNode } from "react";
import { ShRow } from "../controls";

/** What a request for a file answers, as the host's file member does: the chosen file's name, or
 *  why there is none. A `cancelled` reason is the user closing the picker. */
export type ShFileAnswer =
  | {
      /** A file was chosen. */
      ok: true;
      /** The chosen file's name. */
      name: string;
    }
  | {
      ok: false;
      /** Why there is no file; `cancelled` when the user closed the picker. */
      reason: string;
      /** A text that says why, for the user. */
      message?: string;
    };

/** The texts of a file row; the library has none of its own. */
export interface ShFileRowTexts {
  /** The button's label. */
  button: string;
  /** The button's label while the request is out ("Opening…"). */
  busy: string;
  /** The line under the label before any file is chosen. */
  none: string;
  /** The failure shown when the answer brings no message of its own. */
  failed: string;
}

/** Props of {@link ShFileRow}. */
export interface ShFileRowProps {
  /** The row's name. */
  label: ReactNode;
  /** Asks the host for a file, such as opening or saving one through its picker. */
  pick: () => Promise<ShFileAnswer>;
  /** The file chosen before, shown until another one is. */
  name?: string;
  /** The row's button, busy, empty and failure texts. */
  texts: ShFileRowTexts;
  /** Dims the row and ignores activation. */
  disabled?: boolean;
}

interface Picked {
  busy: boolean;
  name?: string;
  failure?: string;
}

// A closed picker keeps the file chosen before and says nothing.
function settle(before: Picked, answer: ShFileAnswer): Picked {
  if (answer.ok) return { busy: false, name: answer.name };
  const failure = answer.reason === "cancelled" ? undefined : (answer.message ?? "");
  return { busy: false, name: before.name, failure };
}

function usePick(pick: () => Promise<ShFileAnswer>) {
  const [state, setState] = useState<Picked>({ busy: false });
  const run = () => {
    if (state.busy) return;
    setState({ busy: true, name: state.name });
    pick().then(
      (answer) => setState((before) => settle(before, answer)),
      () => setState((before) => ({ busy: false, name: before.name, failure: "" })),
    );
  };
  return { state, run };
}

function FileLine(p: { state: Picked; name?: string; texts: ShFileRowTexts }) {
  if (p.state.failure !== undefined) {
    return (
      <span className="sh-file-row__failed">
        <span aria-hidden="true">✗ </span>
        {p.state.failure || p.texts.failed}
      </span>
    );
  }
  return <>{p.state.name ?? p.name ?? p.texts.none}</>;
}

/** A file asked of the host: the row's label, the chosen file's name under it, and the button
 *
 * @example
 * <ShFileRow
 *   label="Backup file"
 *   pick={() => host.files.save("backup.json")}
 *   texts={{ button: "Choose", busy: "Opening…", none: "No file chosen", failed: "Could not open" }}
 * />
 *  that asks, which waits for the answer and says when it failed. */
export function ShFileRow(p: ShFileRowProps) {
  const { state, run } = usePick(p.pick);
  return (
    <ShRow
      label={p.label}
      description={
        <span role="status">
          <FileLine state={state} name={p.name} texts={p.texts} />
        </span>
      }
      action={{
        label: state.busy ? p.texts.busy : p.texts.button,
        onActivate: run,
        disabled: p.disabled,
      }}
    />
  );
}
