import { Fragment } from "react";
import type { ReactNode } from "react";
import { ClientMember } from "./member";
import type { ShNotesBlock, ShNotesRun } from "./notes";

// The client's markup tags for the parts of the notes. Inline code has no tag of its own (the
// client's `code` draws a box on a line of its own), so it goes as plain text.
const TAGS = {
  heading: "h3",
  paragraph: "p",
  list: "list",
  numbered: "olist",
  item: "*",
  code: "code",
  strong: "b",
  emphasis: "i",
} as const;

const tagged = (tag: string, text: string) => `[${tag}]${text}[/${tag}]`;

// A bracket of the notes' own must not open a tag: a zero-width space after it keeps it text.
const plain = (text: string) => text.replace(/\[/g, "[\u200B");

function runMarkup(run: ShNotesRun): string {
  let text = plain(run.text);
  if (run.emphasis) text = tagged(TAGS.emphasis, text);
  if (run.strong) text = tagged(TAGS.strong, text);
  return text;
}

const runsMarkup = (runs: readonly ShNotesRun[]) => runs.map(runMarkup).join("");

function blockMarkup(block: ShNotesBlock): string {
  if (block.kind === "heading") return tagged(TAGS.heading, runsMarkup(block.runs));
  if (block.kind === "paragraph") return tagged(TAGS.paragraph, runsMarkup(block.runs));
  if (block.kind === "code") return tagged(TAGS.code, plain(block.text));
  const items = block.items.map((runs) => `[${TAGS.item}]${runsMarkup(runs)}`).join("");
  if (block.start === undefined) return tagged(TAGS.list, items);
  // The client's numbered list counts from 1; a list that starts elsewhere keeps its numbers as
  // paragraphs.
  const { start } = block;
  return start === 1
    ? tagged(TAGS.numbered, items)
    : block.items
        .map((runs, at) => tagged(TAGS.paragraph, `${start + at}. ${runsMarkup(runs)}`))
        .join("");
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

export interface RichTextProps {
  /** The blocks the notes reader gives. */
  blocks: readonly ShNotesBlock[];
}

/** Notes as formatted text: the client's own rich text when the host lends it, else the
 *  library's. A link draws as its text. */
export function RichText(p: RichTextProps) {
  return (
    <ClientMember
      path="text.RichText"
      props={{ text: p.blocks.map(blockMarkup).join("") }}
      fallback={
        <div className="sh-notes">
          {p.blocks.map((block, at) => (
            <Block key={at} block={block} />
          ))}
        </div>
      }
    />
  );
}
