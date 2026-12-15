import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { ShKeptSection, createShSectionMemory } from "../src";
import type { ShMemoryPlace, ShSectionMemory } from "../src";
import { click, render, withProvider } from "./helpers";

const settle = () => act(() => new Promise((done) => setTimeout(done, 0)));

function place(kept?: unknown) {
  const values = new Map<string, unknown>(kept === undefined ? [] : [["sections", kept]]);
  const set = vi.fn((key: string, value: unknown) => {
    values.set(key, value);
    return Promise.resolve();
  });
  let answer: (value: unknown) => void = () => undefined;
  const later = new Promise((done) => {
    answer = done;
  });
  return {
    values,
    set,
    now: { get: (key: string) => values.get(key), set } satisfies ShMemoryPlace,
    later: { get: () => later, set } satisfies ShMemoryPlace,
    answer: (value: unknown) => act(() => answer(value)),
  };
}

const section = (memory: ShSectionMemory, defaultOpen?: boolean) => (
  <ShKeptSection id="tools" memory={memory} title="Tools" defaultOpen={defaultOpen}>
    <p className="inside">Rows</p>
  </ShKeptSection>
);

const header = (container: HTMLElement) => container.querySelector(".sh-collapsible__header");
const isOpen = (container: HTMLElement) => container.querySelector(".inside") !== null;

describe("Kept section", () => {
  it("opens as declared until the user chooses, then as the user left it", async () => {
    const memory = createShSectionMemory();
    await settle();
    const first = render(withProvider(section(memory, false)));
    expect(isOpen(first.container)).toBe(false);
    click(header(first.container));
    expect(isOpen(first.container)).toBe(true);
    first.unmount();
    const again = render(withProvider(section(memory, false)));
    expect(isOpen(again.container)).toBe(true);
    expect(memory.isOpen("tools")).toBe(true);
    expect(memory.isOpen("other")).toBeUndefined();
  });

  it("opens by default, as a collapsible section does", async () => {
    const { container } = render(withProvider(section(createShSectionMemory())));
    await settle();
    expect(isOpen(container)).toBe(true);
  });

  it("reads its place once and writes every choice to it under its key", async () => {
    const kept = place({ tools: true, broken: "yes" });
    const get = vi.spyOn(kept.now, "get");
    const memory = createShSectionMemory(kept.now);
    const { container } = render(withProvider(section(memory, false)));
    await settle();
    expect(isOpen(container)).toBe(true);
    expect(memory.isOpen("broken")).toBeUndefined();
    click(header(container));
    expect(isOpen(container)).toBe(false);
    await settle();
    expect(kept.set).toHaveBeenLastCalledWith("sections", { tools: false });
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("takes another key", async () => {
    const kept = place();
    const memory = createShSectionMemory(kept.now, { key: "panel" });
    await settle();
    memory.keep("a", true);
    await settle();
    expect(kept.values.get("panel")).toEqual({ a: true });
  });

  it("writes a choice made at once after what was kept, never over it", async () => {
    const kept = place({ a: true });
    const memory = createShSectionMemory(kept.now);
    memory.keep("b", false);
    expect(kept.set).not.toHaveBeenCalled();
    await settle();
    expect(kept.values.get("sections")).toEqual({ a: true, b: false });
    expect(memory.isOpen("a")).toBe(true);
  });

  it("keeps a choice made before the read arrives over what was kept", async () => {
    const kept = place();
    const memory = createShSectionMemory(kept.later);
    const { container } = render(withProvider(section(memory, false)));
    click(header(container));
    await kept.answer({ tools: false, logs: true });
    expect(isOpen(container)).toBe(true);
    expect(memory.isOpen("logs")).toBe(true);
  });

  it("opens a drawn section when its state comes from the place or from outside", async () => {
    const kept = place();
    const memory = createShSectionMemory(kept.later);
    const { container } = render(withProvider(section(memory, false)));
    await kept.answer({ tools: true });
    expect(isOpen(container)).toBe(true);
    act(() => memory.keep("tools", false));
    expect(isOpen(container)).toBe(false);
  });

  it("tells a failed read or write, and goes on", async () => {
    const onError = vi.fn();
    const set = vi.fn();
    const unread = createShSectionMemory(
      { get: () => Promise.reject(new Error("read")), set },
      { onError },
    );
    await settle();
    unread.keep("tools", true);
    await settle();
    expect(unread.isOpen("tools")).toBe(true);
    expect(set).not.toHaveBeenCalled();
    const unwritten = createShSectionMemory(
      { get: () => undefined, set: () => Promise.reject(new Error("write")) },
      { onError },
    );
    unwritten.keep("tools", false);
    await settle();
    expect(onError.mock.calls.map(([error]) => (error as Error).message)).toEqual([
      "read",
      "read",
      "write",
    ]);
    expect(unwritten.isOpen("tools")).toBe(false);
  });

  it("reads again after a failed read, and writes the new choice with what was kept", async () => {
    const kept = place({ a: true });
    const get = vi
      .fn<(key: string) => unknown>()
      .mockRejectedValueOnce(new Error("busy"))
      .mockImplementation((key) => kept.values.get(key));
    const memory = createShSectionMemory({ get, set: kept.set }, { onError: () => undefined });
    await settle();
    memory.keep("b", false);
    await settle();
    expect(get).toHaveBeenCalledTimes(2);
    expect(kept.set).toHaveBeenCalledTimes(1);
    expect(kept.values.get("sections")).toEqual({ a: true, b: false });
    expect(memory.isOpen("a")).toBe(true);
  });

  it("goes on when its error handler throws", async () => {
    const kept = place({ a: true });
    const memory = createShSectionMemory(
      { get: kept.now.get, set: () => Promise.reject(new Error("write")) },
      {
        onError: () => {
          throw new Error("handler");
        },
      },
    );
    memory.keep("b", true);
    await settle();
    memory.keep("c", false);
    await settle();
    expect(memory.isOpen("a")).toBe(true);
    expect(memory.isOpen("c")).toBe(false);
  });

  it("tells a write that throws, and keeps the choice", async () => {
    const onError = vi.fn();
    const memory = createShSectionMemory(
      {
        get: () => undefined,
        set: () => {
          throw new Error("full");
        },
      },
      { onError },
    );
    await settle();
    memory.keep("tools", true);
    await settle();
    expect(onError).toHaveBeenCalledWith(new Error("full"));
    expect(memory.isOpen("tools")).toBe(true);
  });

  it("stops telling a listener that left", async () => {
    const memory = createShSectionMemory();
    await settle();
    const listener = vi.fn();
    const leave = memory.subscribe(listener);
    memory.keep("a", true);
    leave();
    memory.keep("a", false);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("still tells the caller of each toggle", async () => {
    const onToggle = vi.fn();
    const { container } = render(
      withProvider(
        <ShKeptSection id="x" memory={createShSectionMemory()} title="X" onToggle={onToggle} />,
      ),
    );
    await settle();
    click(header(container));
    expect(onToggle).toHaveBeenCalledWith(false);
  });
});
