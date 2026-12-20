import { Fragment } from "react";
import type { ReactNode } from "react";
import { useClientMember } from "../provider";
import type { ShNotesBlock, ShNotesRun } from "./notes";

// The client's markup tags are named where they are used: `h3`, `p`, `list`, `olist`, `*`, `code`,
// `b` and `i`. Inline code has no tag of its own (the client's `code` draws a box on a line of its
// own), so it goes as plain text.
const tagged = (tag: string, text: string) => `[${tag}]${text}[/${tag}]`;

// A bracket of the notes' own must not open a tag: a zero-width space after it keeps it text.
const plain = (text: string) => text.replace(/\[/g, "[\u200B");

function runMarkup(run: ShNotesRun): string {
  let text = plain(run.text);
  if (run.emphasis) text = tagged("i", text);
  if (run.strong) text = tagged("b", text);
  return text;
}

const runsMarkup = (runs: readonly ShNotesRun[]) => runs.map(runMarkup).join("");

function blockMarkup(block: ShNotesBlock): string {
  if (block.kind === "heading") return tagged("h3", runsMarkup(block.runs));
  if (block.kind === "paragraph") return tagged("p", runsMarkup(block.runs));
  if (block.kind === "code") return tagged("code", plain(block.text));
  const items = block.items.map((runs) => `[*]${runsMarkup(runs)}`).join("");
  if (block.start === undefined) return tagged("list", items);
  // The client's numbered list counts from 1; a list that starts elsewhere keeps its numbers as
  // paragraphs.
  const { start } = block;
  return start === 1
    ? tagged("olist", items)
    : block.items.map((runs, at) => tagged("p", `${start + at}. ${runsMarkup(runs)}`)).join("");
}

function drawRuns(runs: readonly ShNotesRun[]): ReactNode {
  return runs.map((run, at) => {
    let node: ReactNode = run.text;
    if (run.code) node = <code className="sh-mono">{node}</code>;
    if (run.emphasis) node = <em>{node}</em>;
    if (run.strong) node = <strong>{node}</strong>;
    return <Fragment key={at}>{node}</Fragment>;
  });
}

function Block(p: { block: ShNotesBlock }) {
  const { block } = p;
  if (block.kind === "heading")
    return <h3 className="sh-notes__heading">{drawRuns(block.runs)}</h3>;
  if (block.kind === "paragraph") return <p className="sh-notes__text">{drawRuns(block.runs)}</p>;
  if (block.kind === "code") return <pre className="sh-notes__code">{block.text}</pre>;
  const items = block.items.map((runs, at) => <li key={at}>{drawRuns(runs)}</li>);
  return block.start === undefined ? (
    <ul className="sh-notes__list">{items}</ul>
  ) : (
    <ol className="sh-notes__list" start={block.start}>
      {items}
    </ol>
  );
}

/** Props of {@link RichText}. */
export interface RichTextProps {
  /** The blocks the notes reader gives. */
  blocks: readonly ShNotesBlock[];
}

/** Notes as formatted text: the client's own rich text when the host lends it, else the
 *  library's. A link draws as its text. */
export function RichText(p: RichTextProps) {
  return useClientMember(
    "text.RichText",
    { text: p.blocks.map(blockMarkup).join("") },
    <div className="sh-notes">
      {p.blocks.map((block, at) => (
        <Block key={at} block={block} />
      ))}
    </div>,
  );
}
