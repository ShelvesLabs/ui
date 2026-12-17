// The notes reader: release notes written in a subset of Markdown (headings, paragraphs, lists
// one level deep, emphasis, strong, inline code, fenced code blocks and links), read into blocks
// and runs. Whatever is outside the subset stays text, as written.

/** A stretch of the notes' text with the marks it carries. */
export interface ShNotesRun {
  /** The text of the stretch. */
  readonly text: string;
  /** Set for bold text. */
  readonly strong?: boolean;
  /** Set for italic text. */
  readonly emphasis?: boolean;
  /** Set for inline code. */
  readonly code?: boolean;
  /** The address of a link. The library draws the text and never opens the address. */
  readonly link?: string;
}

/** One block of notes. A list is numbered from `start`, or bulleted when it has none. */
export type ShNotesBlock =
  | {
      /** What the block is. */
      readonly kind: "heading";
      /** 1 for `#`, 2 for `##`, and so on. */
      readonly level: number;
      /** The heading's text. */
      readonly runs: readonly ShNotesRun[];
    }
  | {
      readonly kind: "paragraph";
      /** The paragraph's text. */
      readonly runs: readonly ShNotesRun[];
    }
  | {
      readonly kind: "list";
      /** The first item's number in a numbered list. */
      readonly start?: number;
      /** Each item's text. */
      readonly items: readonly (readonly ShNotesRun[])[];
    }
  | {
      readonly kind: "code";
      /** The block's code, as written. */
      readonly text: string;
    };

/** Notes as read; `cut` says the text was longer than the reader takes. */
export interface ShNotes {
  /** The notes' blocks, in order. */
  readonly blocks: readonly ShNotesBlock[];
  /** True when the text was longer than the reader takes and ends at its last line break within the limit. */
  readonly cut: boolean;
}

// In UTF-8 bytes.
const LIMIT = 16 * 1024;

// The text within the limit: a longer one ends at its last line break inside it.
function within(text: string): { text: string; cut: boolean } {
  // A UTF-16 unit never takes more than three bytes.
  if (text.length * 3 <= LIMIT) return { text, cut: false };
  let bytes = 0;
  let end = 0;
  for (const char of text) {
    const code = char.codePointAt(0) as number;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (bytes > LIMIT) {
      const kept = text.slice(0, end);
      const line = kept.lastIndexOf("\n");
      return { text: line > 0 ? kept.slice(0, line) : kept, cut: true };
    }
    end += char.length;
  }
  return { text, cut: false };
}

type Marks = Omit<ShNotesRun, "text">;

const PUNCTUATION = /[!-/:-@[-`{-~]/;
const WORD = /[\p{L}\p{N}]/u;

// Real notes nest marks two or three deep; past this they stay text, so no text recurses far.
const DEPTH = 8;

const isWord = (char: string | undefined) => WORD.test(char ?? "");
const isSpace = (char: string | undefined) => !/\S/.test(char ?? "");

function runLength(text: string, at: number): number {
  let length = 1;
  while (text[at + length] === text[at]) length++;
  return length;
}

// Where the run of `size` marks that closes an emphasis opened before `from` starts, or -1.
function closerOf(text: string, from: number, mark: string, size: number): number {
  for (let at = from; at < text.length; ) {
    if (text[at] === "\\") at += 2;
    else if (text[at] !== mark) at++;
    else {
      const length = runLength(text, at);
      const closes = length === size && at > from && !isSpace(text[at - 1]);
      if (closes && (mark === "*" || !isWord(text[at + length]))) return at;
      at += length;
    }
  }
  return -1;
}

// For each `[`, where the `]` that closes it sits.
function bracketPairs(text: string): Map<number, number> {
  const pairs = new Map<number, number>();
  const open: number[] = [];
  for (let at = 0; at < text.length; at++) {
    if (text[at] === "\\") at++;
    else if (text[at] === "[") open.push(at);
    else if (text[at] === "]" && open.length) pairs.set(open.pop() as number, at);
  }
  return pairs;
}

// A bracketed label followed by a parenthesized address, as a link and an image write them.
function linkAt(text: string, open: number, pairs: Map<number, number>) {
  const close = pairs.get(open);
  const end = close !== undefined && text[close + 1] === "(" ? text.indexOf(")", close + 2) : -1;
  if (close === undefined || end < 0) return null;
  // A title may follow the address.
  const address = text
    .slice(close + 2, end)
    .trim()
    .split(/\s+/)[0];
  return {
    label: text.slice(open + 1, close),
    address: address.replace(/^<(.*)>$/, "$1"),
    end: end + 1,
  };
}

function inline(text: string, marks: Marks = {}, runs: ShNotesRun[] = [], depth = 0) {
  const pairs = bracketPairs(text);
  // The marks already known to have no closer further on.
  const unclosed = new Set<string>();
  let plain = "";
  const flush = () => {
    if (plain !== "") runs.push({ text: plain, ...marks });
    plain = "";
  };
  const nested = (inner: string, added: Marks) => {
    flush();
    inline(inner, { ...marks, ...added }, runs, depth + 1);
  };
  for (let at = 0; at < text.length; ) {
    const char = text[at];
    const image = char === "!" && text[at + 1] === "[";
    const link =
      depth < DEPTH && (char === "[" || image) ? linkAt(text, image ? at + 1 : at, pairs) : null;
    if (char === "\\" && PUNCTUATION.test(text[at + 1] ?? "")) {
      plain += text[at + 1];
      at += 2;
    } else if (char === "`") {
      const size = runLength(text, at);
      const fence = "`".repeat(size);
      let close = text.indexOf(fence, at + size);
      // Only a run of the same length closes.
      while (close >= 0 && (text[close + size] === "`" || text[close - 1] === "`"))
        close = text.indexOf(fence, close + runLength(text, close));
      if (close < 0) {
        plain += fence;
        at += size;
      } else {
        flush();
        runs.push({ text: text.slice(at + size, close).trim(), ...marks, code: true });
        at = close + size;
      }
    } else if (link && image) {
      plain += link.label;
      at = link.end;
    } else if (link) {
      nested(link.label, { link: link.address });
      at = link.end;
    } else if (char === "*" || char === "_") {
      const size = runLength(text, at);
      const opens =
        depth < DEPTH &&
        size <= 3 &&
        !unclosed.has(char + size) &&
        !isSpace(text[at + size]) &&
        (char === "*" || !isWord(text[at - 1]));
      const close = opens ? closerOf(text, at + size, char, size) : -1;
      if (close < 0) {
        if (opens) unclosed.add(char + size);
        plain += char.repeat(size);
        at += size;
      } else {
        nested(text.slice(at + size, close), {
          ...(size !== 2 && { emphasis: true }),
          ...(size !== 1 && { strong: true }),
        });
        at = close + size;
      }
    } else {
      plain += char;
      at++;
    }
  }
  flush();
  return runs;
}

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const HEADING = /^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/;
const BULLET = /^ {0,3}[-*+][ \t]+(.*)$/;
const NUMBERED = /^ {0,3}(\d{1,9})[.)][ \t]+(.*)$/;

/** Reads a notes text into blocks and runs; at most 16 KiB of it. */
export function readNotes(text: string): ShNotes {
  const kept = within(text.replace(/\r\n?/g, "\n"));
  const lines = kept.text.split("\n");
  const blocks: ShNotesBlock[] = [];
  let paragraph: string[] = [];
  let list: { start?: number; items: string[] } | null = null;
  const flush = () => {
    if (paragraph.length > 0) blocks.push({ kind: "paragraph", runs: inline(paragraph.join(" ")) });
    if (list)
      blocks.push({ kind: "list", start: list.start, items: list.items.map((i) => inline(i)) });
    paragraph = [];
    list = null;
  };
  for (let at = 0; at < lines.length; at++) {
    const line = lines[at];
    const fence = FENCE.exec(line)?.[1];
    const heading = HEADING.exec(line);
    const numbered = NUMBERED.exec(line);
    const item = numbered ?? BULLET.exec(line);
    if (fence) {
      flush();
      const closes = (other: string) => {
        const marks = FENCE.exec(other)?.[1] ?? "";
        return marks.startsWith(fence) && other.trim() === marks;
      };
      let end = at + 1;
      while (end < lines.length && !closes(lines[end])) end++;
      blocks.push({ kind: "code", text: lines.slice(at + 1, end).join("\n") });
      at = end;
    } else if (heading) {
      flush();
      blocks.push({ kind: "heading", level: heading[1].length, runs: inline(heading[2]) });
    } else if (item) {
      const start = numbered ? Number(numbered[1]) : undefined;
      // A paragraph, or a list of the other kind, ends where this item starts.
      if (paragraph.length > 0 || (list && (list.start === undefined) !== (start === undefined)))
        flush();
      list ??= { start, items: [] };
      list.items.push(item[item.length - 1]);
    } else if (line.trim() === "") flush();
    else if (list) list.items[list.items.length - 1] += ` ${line.trim()}`;
    else paragraph.push(line.trim());
  }
  flush();
  return { blocks, cut: kept.cut };
}
