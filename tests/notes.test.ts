import { describe, expect, it } from "vitest";
import { readNotes } from "../src/client";

const text = (...runs: string[]) => runs.map((run) => ({ text: run }));

describe("Notes reader", () => {
  it("reads headings, paragraphs and both kinds of list", () => {
    const notes = readNotes(
      [
        "# 1.4.0",
        "### Fixed ###",
        "",
        "A first line",
        "that goes on.",
        "",
        "- one",
        "* two",
        "  + nested stays an item",
        "",
        "3. third",
        "4) fourth",
        "   still the fourth",
      ].join("\r\n"),
    );
    expect(notes).toEqual({
      cut: false,
      blocks: [
        { kind: "heading", level: 1, runs: text("1.4.0") },
        { kind: "heading", level: 3, runs: text("Fixed") },
        { kind: "paragraph", runs: text("A first line that goes on.") },
        { kind: "list", items: [text("one"), text("two"), text("nested stays an item")] },
        { kind: "list", start: 3, items: [text("third"), text("fourth still the fourth")] },
      ],
    });
  });

  it("ends a list where one of the other kind, or a blank line, begins", () => {
    const { blocks } = readNotes("intro\n- a\n1. b\n\n2. c");
    expect(blocks.map((block) => block.kind)).toEqual(["paragraph", "list", "list", "list"]);
    expect(blocks.slice(1)).toMatchObject([{ items: [text("a")] }, { start: 1 }, { start: 2 }]);
  });

  it("marks emphasis, strong, inline code and links on the runs", () => {
    const [paragraph] = readNotes(
      'Plain *soft* **hard** ***both*** __also hard__ `a * b` and [the **full** notes](https://example.invalid/notes "title").',
    ).blocks;
    expect(paragraph).toEqual({
      kind: "paragraph",
      runs: [
        { text: "Plain " },
        { text: "soft", emphasis: true },
        { text: " " },
        { text: "hard", strong: true },
        { text: " " },
        { text: "both", emphasis: true, strong: true },
        { text: " " },
        { text: "also hard", strong: true },
        { text: " " },
        { text: "a * b", code: true },
        { text: " and " },
        { text: "the ", link: "https://example.invalid/notes" },
        { text: "full", link: "https://example.invalid/notes", strong: true },
        { text: " notes", link: "https://example.invalid/notes" },
        { text: "." },
      ],
    });
  });

  it("keeps a code block as written, up to its closing fence or the end", () => {
    const { blocks } = readNotes(
      "```sh\nnpm run **build**\n\n  # not a heading\n```\nafter\n~~~\nopen",
    );
    expect(blocks).toEqual([
      { kind: "code", text: "npm run **build**\n\n  # not a heading" },
      { kind: "paragraph", runs: text("after") },
      { kind: "code", text: "open" },
    ]);
  });

  it("reads anything outside the subset as text, and an image as its description", () => {
    const lines = [
      "<b>raw</b> &amp; <https://example.invalid>",
      "",
      "> quoted",
      "",
      "| a | b |",
      "",
      "![A screenshot](https://example.invalid/shot.png) [not a link] [nor this][ref]",
      "",
      "snake_case_name, 2 * 3 * 4, a lone ** and an \\*escaped\\* star, `unclosed",
      "",
      "#hashtag",
    ];
    expect(readNotes(lines.join("\n")).blocks).toEqual([
      { kind: "paragraph", runs: text("<b>raw</b> &amp; <https://example.invalid>") },
      { kind: "paragraph", runs: text("> quoted") },
      { kind: "paragraph", runs: text("| a | b |") },
      { kind: "paragraph", runs: text("A screenshot [not a link] [nor this][ref]") },
      {
        kind: "paragraph",
        runs: text("snake_case_name, 2 * 3 * 4, a lone ** and an *escaped* star, `unclosed"),
      },
      { kind: "paragraph", runs: text("#hashtag") },
    ]);
  });

  it("cuts a text over 16 KiB at its last line break within the size, and says so", () => {
    const line = `${"é".repeat(49)}\n`;
    const notes = readNotes(line.repeat(205));
    expect(notes.cut).toBe(true);
    const [paragraph] = notes.blocks;
    const kept = paragraph.kind === "paragraph" ? paragraph.runs[0].text : "";
    // A line and its break take 99 bytes: 165 whole lines fit in 16,384.
    expect(kept.split(" ")).toHaveLength(165);
    expect(kept.endsWith("é".repeat(49))).toBe(true);
    expect(readNotes("a\n".repeat(8192)).cut).toBe(false);
    expect(readNotes(`${"a".repeat(16384)}b`)).toMatchObject({ cut: true });
  });

  it("reads marks that never close, or nest without end, as text", () => {
    const open = readNotes("*a ".repeat(5000)).blocks[0];
    expect(open).toEqual({ kind: "paragraph", runs: text("*a ".repeat(5000).trim()) });
    const nested = readNotes(`${"*a **b ".repeat(600)}${"b** a* ".repeat(600)}`).blocks[0];
    expect(nested.kind).toBe("paragraph");
    const brackets = readNotes("[".repeat(16000)).blocks[0];
    expect(brackets).toEqual({ kind: "paragraph", runs: text("[".repeat(16000)) });
  });
});
