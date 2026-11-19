import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ShButton, ShLogLine, ShLogView, filterLogEntries } from "../src";
import type { ShLogEntry, ShLogFilterOption, ShLogViewProps } from "../src";
import { click, key, recordListeners, render, withProvider } from "./helpers";

const ENTRIES: ShLogEntry[] = [
  {
    id: "1",
    level: "info",
    source: "frontend",
    message: "boot: notes ready",
    time: "17:21:40",
    plugin: "example-plugin",
  },
  {
    id: "2",
    level: "error",
    source: "backend",
    message: "get_sync_folder: sync settings not found",
    time: "17:21:32",
    plugin: "example-plugin",
    detail: {
      summary: "get_sync_folder failed after 3 ms",
      fields: [{ key: "effect", label: "effect", value: "Synced notebooks hidden" }],
    },
  },
  {
    id: "3",
    level: "warning",
    source: "host",
    message: "quiet update held",
    time: "17:20:02",
    plugin: "example-plugin",
    detail: { summary: "held" },
  },
  {
    id: "4",
    level: "debug",
    source: "frontend",
    message: "focus restore",
    time: "17:21:29",
    plugin: "org.example.clock",
  },
];
const LEVELS: ShLogFilterOption[] = [
  { value: "all", label: "All levels" },
  { value: "problems", label: "Errors + warnings", match: ["error", "warning"] },
];
const SOURCES: ShLogFilterOption[] = [
  { value: "all", label: "All sources" },
  { value: "backend", label: "backend", match: ["backend"] },
];

const BASE = {
  levelOptions: LEVELS,
  sourceOptions: SOURCES,
  levelMenuTitle: "Level",
  sourceMenuTitle: "Source",
  countText: (shown: number, total: number) => `${shown} of ${total} · live`,
};

function View(props: { onCopy?: () => void; entries?: ShLogEntry[] } & Partial<ShLogViewProps>) {
  const [level, setLevel] = useState("all");
  const [source, setSource] = useState("all");
  const [plugin, setPlugin] = useState(true);
  const { onCopy, entries, ...rest } = props;
  return (
    <ShLogView
      {...BASE}
      entries={entries ?? ENTRIES}
      totalCount={142}
      level={level}
      onLevelChange={setLevel}
      source={source}
      onSourceChange={setSource}
      plugin={
        plugin
          ? { id: "example-plugin", label: "Example Plugin", removeLabel: "Show all plugins" }
          : null
      }
      onClearPlugin={() => setPlugin(false)}
      entryActions={() => <ShButton onActivate={onCopy ?? (() => undefined)}>Copy entry</ShButton>}
      {...rest}
    />
  );
}

const lines = (root: HTMLElement) =>
  Array.from(root.querySelectorAll(".sh-log__message")).map((m) => m.textContent);
const count = (root: HTMLElement) => root.querySelector(".sh-log-view__count")?.textContent;

describe("Logs", () => {
  it("writes the level as text, so it is not conveyed by color alone", () => {
    const { container } = render(
      withProvider(<ShLogLine level="warning" source="host" message="held" time="17:20" />),
    );
    expect(container.querySelector(".sh-log")?.getAttribute("data-sh-level")).toBe("warning");
    expect(container.querySelector(".sh-log__level")?.textContent).toBe("WARNING");
    expect(container.querySelector(".sh-log__level")?.getAttribute("data-sh-level")).toBe(
      "warning",
    );
    expect(container.querySelector(".sh-log__source")?.textContent).toBe("host");
    expect(container.querySelector(".sh-log__time")?.textContent).toBe("17:20");
    const custom = render(
      withProvider(
        <ShLogLine level="warning" levelLabel="AVISO" source="host" message="held" time="17:20" />,
      ),
    );
    expect(custom.container.querySelector(".sh-log__level")?.textContent).toBe("AVISO");
  });

  it("filters by the plugin chip and shows the counter text from props", () => {
    const { container } = render(withProvider(<View />));
    expect(lines(container)).toHaveLength(3);
    expect(count(container)).toBe("3 of 142 · live");
    expect(container.querySelector(".sh-log-view__count")?.getAttribute("aria-live")).toBe(
      "polite",
    );
    const chip = container.querySelector(".sh-chip[data-sh-selected='true']");
    expect(chip?.textContent).toContain("Example Plugin");
    expect(chip?.getAttribute("aria-label")).toBe("Show all plugins");
    click(chip);
    expect(lines(container)).toHaveLength(4);
    expect(container.querySelector(".sh-chip[data-sh-selected='true']")).toBeNull();
  });

  it("removes the plugin filter with B / Escape on the chip", () => {
    const { container } = render(withProvider(<View />));
    key(container.querySelector(".sh-chip[data-sh-selected='true']"), "Escape");
    expect(lines(container)).toHaveLength(4);
  });

  it("filters by level and source through the pickers", () => {
    const { container } = render(withProvider(<View />));
    const levelChip = container.querySelectorAll(".sh-dropdown .sh-chip")[0];
    expect(levelChip.textContent).toContain("All levels");
    click(levelChip);
    const options = container.querySelectorAll("[role='option']");
    expect(Array.from(options).map((o) => o.getAttribute("aria-selected"))).toEqual([
      "true",
      "false",
    ]);
    click(options[1]);
    expect(container.querySelector("[role='listbox']")).toBeNull();
    expect(lines(container)).toEqual([
      "get_sync_folder: sync settings not found",
      "quiet update held",
    ]);
    click(container.querySelectorAll(".sh-dropdown .sh-chip")[1]);
    click(container.querySelectorAll("[role='option']")[1]);
    expect(lines(container)).toEqual(["get_sync_folder: sync settings not found"]);
    expect(count(container)).toBe("1 of 142 · live");
  });

  it("expands one entry at a time with its detail and actions", () => {
    const onCopy = vi.fn();
    const { container } = render(withProvider(<View onCopy={onCopy} />));
    const errorLine = container.querySelectorAll(".sh-log__line")[1];
    expect(errorLine.getAttribute("aria-expanded")).toBe("false");
    click(errorLine);
    expect(errorLine.getAttribute("aria-expanded")).toBe("true");
    expect(container.querySelector(".sh-log__summary")?.textContent).toBe(
      "get_sync_folder failed after 3 ms",
    );
    expect(container.querySelector("dl.sh-log__fields .sh-log__field dd")?.textContent).toBe(
      "Synced notebooks hidden",
    );
    click(container.querySelector(".sh-log__actions button"));
    expect(onCopy).toHaveBeenCalled();
    click(errorLine);
    expect(container.querySelector(".sh-log__detail")).toBeNull();
  });

  it("shows the empty text when no entry passes the filters", () => {
    const { container } = render(
      withProvider(<View entries={[ENTRIES[3]]} emptyText="Nothing here" />),
    );
    expect(lines(container)).toHaveLength(0);
    expect(container.querySelector(".sh-log-view__list .sh-section__note")?.textContent).toBe(
      "Nothing here",
    );
  });

  it("shows the plugin chip while it filters, removable only by callback", () => {
    const { container } = render(withProvider(<View onClearPlugin={undefined} />));
    expect(lines(container)).toHaveLength(3);
    const chip = container.querySelector(".sh-chip[data-sh-selected='true']");
    expect(chip?.textContent).toBe("Example Plugin");
    expect(chip?.hasAttribute("aria-label")).toBe(false);
    expect(chip?.querySelector(".sh-chip__remove")).toBeNull();
  });

  const many = (n: number): ShLogEntry[] =>
    Array.from({ length: n }, (_, i) => ({
      id: String(i),
      level: "info",
      source: "frontend",
      message: `line ${i}`,
      time: "17:00",
    }));
  const moreLabel = (hidden: number) => `Show more (${hidden} hidden)`;
  const moreButton = (root: HTMLElement) =>
    root.querySelector(".sh-log-view__more button") as HTMLElement | null;

  it("draws a window of matching lines that a button after the log grows", () => {
    const countText = vi.fn((shown: number, total: number) => `${shown} of ${total}`);
    const { container } = render(
      withProvider(
        <ShLogView
          {...BASE}
          entries={many(5000)}
          level="all"
          onLevelChange={() => undefined}
          source="all"
          onSourceChange={() => undefined}
          countText={countText}
          lineWindow={{ size: 200, moreLabel }}
        />,
      ),
    );
    expect(container.querySelectorAll(".sh-log")).toHaveLength(200);
    expect(lines(container)[0]).toBe("line 0");
    expect(moreButton(container)?.textContent).toBe("Show more (4800 hidden)");
    expect(count(container)).toBe("5000 of 5000");
    expect(container.querySelector("[role='log'] .sh-log-view__more")).toBeNull();
    click(moreButton(container));
    expect(container.querySelectorAll(".sh-log")).toHaveLength(400);
    expect(lines(container)[399]).toBe("line 399");
    expect(moreButton(container)?.textContent).toBe("Show more (4600 hidden)");
  });

  it("announces the lines as a named log, and expands only a line with a detail", () => {
    const { container } = render(withProvider(<View ariaLabel="Plugin log" />));
    const log = container.querySelector("[role='log']");
    expect(log?.getAttribute("aria-label")).toBe("Plugin log");
    const [plain, withDetail] = Array.from(container.querySelectorAll(".sh-log__line"));
    expect(plain.hasAttribute("aria-expanded")).toBe(false);
    click(plain);
    expect(container.querySelector(".sh-log__detail")).toBeNull();
    expect(withDetail.getAttribute("aria-expanded")).toBe("false");
  });

  it("follows a controlled expanded line and reports the change", () => {
    const onExpandedChange = vi.fn();
    const { container, rerender } = render(
      withProvider(<View expandedId="3" onExpandedChange={onExpandedChange} />),
    );
    const lines = () => Array.from(container.querySelectorAll(".sh-log__line"));
    expect(lines().map((l) => l.getAttribute("aria-expanded"))).toEqual([null, "false", "true"]);
    click(lines()[1]);
    expect(onExpandedChange).toHaveBeenCalledWith("2");
    expect(lines()[2].getAttribute("aria-expanded")).toBe("true");
    rerender(withProvider(<View expandedId={null} />));
    expect(container.querySelector(".sh-log__detail")).toBeNull();
  });

  it("keeps the entries that pass every given criterion, in order", () => {
    const ids = (f: Parameters<typeof filterLogEntries>[1]) =>
      filterLogEntries(ENTRIES, f).map((e) => e.id);
    expect(ids({})).toEqual(["1", "2", "3", "4"]);
    expect(ids({ levels: ["error", "warning"] })).toEqual(["2", "3"]);
    expect(ids({ sources: ["frontend"] })).toEqual(["1", "4"]);
    expect(ids({ plugin: "example-plugin", sources: ["frontend"] })).toEqual(["1"]);
    expect(ids({ levels: [] })).toEqual([]);
  });

  it("shows new entries at once, adding no listener", () => {
    const listeners = recordListeners();
    try {
      const { container, rerender } = render(withProvider(<View entries={ENTRIES.slice(0, 2)} />));
      expect(lines(container)).toHaveLength(2);
      listeners.added.length = 0;
      rerender(withProvider(<View entries={ENTRIES} />));
      expect(lines(container)).toHaveLength(3);
      expect(listeners.added).toEqual([]);
    } finally {
      listeners.restore();
    }
  });

  it("takes the more-lines button away once every match is drawn", () => {
    const { container } = render(
      withProvider(
        <View entries={many(250)} plugin={null} lineWindow={{ size: 200, moreLabel }} />,
      ),
    );
    click(moreButton(container));
    expect(container.querySelectorAll(".sh-log")).toHaveLength(250);
    expect(moreButton(container)).toBeNull();
  });
});
