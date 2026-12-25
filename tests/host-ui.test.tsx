import { act } from "react";
import type { ReactNode } from "react";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { ShButton, ShProvider, ShToggleRow } from "../src";
import type { HostUiPort, ShClientLook } from "../src";
import { composeHostUi, holdClientLook } from "../src/host-ui";
import type { HostUiMember, HostUiSource } from "../src/host-ui";
import { render, silenced, withProvider } from "./helpers";

type Held = Partial<Record<HostUiMember, unknown>>;

// A source over `held`, by member path, that counts the reads of each member and tells its
// listeners when `change` puts others in.
function counted(held: Held, revisions?: Record<string, number>) {
  let now = held;
  const reads: string[] = [];
  const listeners = new Set<() => void>();
  const portOf = () => {
    const ui: Record<string, object> = {};
    for (const path of Object.keys(now) as HostUiMember[]) {
      const [family, name] = path.split(".");
      ui[family] ??= {};
      const get = () => {
        reads.push(path);
        return now[path];
      };
      Object.defineProperty(ui[family], name, { enumerable: true, get });
    }
    return { ...ui, revisions } as HostUiPort;
  };
  const current = vi.fn(portOf);
  const source: HostUiSource = {
    current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const change = (next: Held) => {
    now = next;
    for (const listener of [...listeners]) listener();
  };
  return { source, reads, current, listeners, change };
}

const piece = (name: string) =>
  function Piece(p: { onClick?: () => void; children?: ReactNode }) {
    return (
      <button type="button" data-piece={name} onClick={p.onClick}>
        {p.children}
      </button>
    );
  };

const Client = piece("client");
const Spare = piece("spare");
const BUTTON = "controls.ActionButton";
const ROW = "controls.ToggleRow";
const members = [BUTTON, ROW] as const;
const noop = () => undefined;

describe("A port made from sources", () => {
  it("names the members of the port's families only", () => {
    expectTypeOf<"focus.moveTo">().toExtend<HostUiMember>();
    expectTypeOf<"text.RichText">().toExtend<HostUiMember>();
    expectTypeOf<"keyboard.show">().not.toExtend<HostUiMember>();
    expectTypeOf<"look.current">().not.toExtend<HostUiMember>();
  });

  it("takes each member from the first source that has it", () => {
    const first = counted({ [BUTTON]: Client });
    const second = counted({ [BUTTON]: Spare, [ROW]: Spare });
    const { port } = composeHostUi([first.source, second.source], { members });
    expect(port.controls?.ActionButton).toBe(Client);
    expect(port.controls?.ToggleRow).toBe(Spare);
  });

  it("asks no source when it is made, copied or told of a change", () => {
    const one = counted({ [BUTTON]: Client });
    const { port } = composeHostUi([one.source], { members });
    const { controls, ...rest } = { ...port };
    one.change({ [ROW]: Client });
    expect(controls).toBe(port.controls);
    expect(Object.keys(rest)).toEqual(["keyboard", "clientLook", "subscribe", "reportFailure"]);
    expect(one.current).not.toHaveBeenCalled();
    expect(one.reads).toEqual([]);
  });

  it("asks a later source only for what the ones before it lack, once until a change", () => {
    const first = counted({ [BUTTON]: Client });
    const spare = counted({ [BUTTON]: Spare, [ROW]: Spare });
    const { port } = composeHostUi([first.source, spare.source], { members });
    const draw = () => [port.controls?.ActionButton, port.controls?.ToggleRow];
    draw();
    expect(draw()).toEqual([Client, Spare]);
    expect(first.reads).toEqual([BUTTON]);
    expect(spare.reads).toEqual([ROW]);

    first.change({ [BUTTON]: Client, [ROW]: Client });
    expect(draw()).toEqual([Client, Client]);
    expect(spare.reads).toEqual([ROW]);
  });

  it("keeps the answer that no source has a member, until a change", () => {
    const one = counted({});
    const { port } = composeHostUi([one.source], { members });
    expect(port.controls?.ToggleRow).toBeUndefined();
    expect(port.controls?.ToggleRow).toBeUndefined();
    expect(one.current).toHaveBeenCalledTimes(1);
    one.change({ [ROW]: Client });
    expect(port.controls?.ToggleRow).toBe(Client);
  });

  it("has only the members of the list", () => {
    const one = counted({ [BUTTON]: Client, [ROW]: Client, "text.RichText": Client });
    const { port } = composeHostUi([one.source], { members: [BUTTON] });
    expect(Object.keys(port.controls ?? {})).toEqual(["ActionButton"]);
    expect(port.controls?.ToggleRow).toBeUndefined();
    expect(port.text).toBeUndefined();
    expect(one.current).not.toHaveBeenCalled();
  });

  it("passes over a source that throws, with the piece still drawn", () => {
    const fail = () => {
      throw new Error("gone");
    };
    const unread: HostUiSource = { current: fail };
    const broken: HostUiSource = {
      current: () => ({ controls: Object.defineProperty({}, "ActionButton", { get: fail }) }),
    };
    const spare = counted({ [BUTTON]: Spare });
    const { port } = composeHostUi([unread, broken, spare.source], { members });
    const { container } = render(
      withProvider(
        <>
          <ShButton onActivate={noop}>Check</ShButton>
          <ShToggleRow label="Wi-Fi" checked onChange={noop} />
        </>,
        port,
      ),
    );
    expect(container.querySelector("[data-piece='spare']")).not.toBeNull();
    expect(container.querySelector(".sh-row[role='switch']")).not.toBeNull();
  });

  it("passes over a member at another revision", () => {
    const first = counted({ [BUTTON]: Client, [ROW]: Client }, { [BUTTON]: 2, [ROW]: 1 });
    const spare = counted({ [BUTTON]: Spare, [ROW]: Spare });
    const { port } = composeHostUi([first.source, spare.source], { members });
    expect(port.controls?.ActionButton).toBe(Spare);
    expect(port.controls?.ToggleRow).toBe(Client);
  });

  it("puts the keyboard and the look on the port as they are", () => {
    const keyboard = { show: noop };
    const clientLook = { read: () => ({}), subscribe: () => noop };
    const { port } = composeHostUi([], { members, keyboard, clientLook });
    expect(port.keyboard).toBe(keyboard);
    expect(port.clientLook).toBe(clientLook);
  });
});

describe("A port made from sources, its changes", () => {
  it("tells its listeners once the new member can be read", () => {
    const one = counted({ [BUTTON]: Spare });
    const { port } = composeHostUi([one.source], { members });
    const seen: unknown[] = [port.controls?.ActionButton];
    port.subscribe?.(() => seen.push(port.controls?.ActionButton));
    one.change({ [BUTTON]: Client });
    expect(seen).toEqual([Spare, Client]);
  });

  it("calls no listener that left, and every other one when some leave during a notice", () => {
    const one = counted({});
    const { port } = composeHostUi([one.source], { members });
    const heard: string[] = [];
    const leave = port.subscribe?.(() => {
      heard.push("first");
      leave?.();
      leaveSecond?.();
    });
    const leaveSecond = port.subscribe?.(() => heard.push("second"));
    port.subscribe?.(() => heard.push("third"));
    one.change({});
    one.change({});
    expect(heard).toEqual(["first", "third", "third"]);
  });

  it("stays the same object, and a copy of it follows the changes", () => {
    const one = counted({ [BUTTON]: Spare });
    const { port } = composeHostUi([one.source], { members });
    const { controls, subscribe } = port;
    const copy = { ...port };
    expect(copy.controls?.ActionButton).toBe(Spare);
    one.change({ [BUTTON]: Client });
    expect(port.controls).toBe(controls);
    expect(port.subscribe).toBe(subscribe);
    expect(copy.controls?.ActionButton).toBe(Client);
  });

  it("puts a member that failed aside in every source, and says so once", () => {
    const first = counted({ [BUTTON]: Client, [ROW]: Client });
    const spare = counted({ [BUTTON]: Spare });
    const onFailure = vi.fn();
    const heard = vi.fn();
    const { port } = composeHostUi([first.source, spare.source], { members, onFailure });
    port.subscribe?.(heard);
    expect(port.controls?.ActionButton).toBe(Client);
    port.reportFailure?.(BUTTON, "Error: no");
    port.reportFailure?.(BUTTON, "Error: again");
    port.reportFailure?.("text.RichText", "Error: not on this port");
    expect(port.controls?.ActionButton).toBeUndefined();
    expect(port.controls?.ToggleRow).toBe(Client);
    expect(onFailure.mock.calls).toEqual([[BUTTON, "Error: no"]]);
    expect(heard).toHaveBeenCalledTimes(1);

    first.change({ [BUTTON]: Client });
    expect(port.controls?.ActionButton).toBeUndefined();
    expect(spare.reads).toEqual([]);
  });

  it("follows no source once stopped, and still answers", () => {
    const one = counted({ [BUTTON]: Client });
    const { port, stop } = composeHostUi([one.source, { current: () => undefined }], { members });
    const heard = vi.fn();
    port.subscribe?.(heard);
    expect(port.controls?.ActionButton).toBe(Client);
    stop();
    expect(one.listeners.size).toBe(0);
    one.change({});
    port.reportFailure?.(ROW, "Error: late");
    expect(heard).not.toHaveBeenCalled();
    expect(port.controls?.ActionButton).toBe(Client);
  });
});

describe("A port made from another one", () => {
  // Two ports over one source, the second with the button only.
  function pair() {
    const one = counted({ [BUTTON]: Spare, [ROW]: Spare });
    const onFailure = vi.fn();
    const whole = composeHostUi([one.source], { members, onFailure });
    const { subscribe, reportFailure } = whole.port;
    const less = composeHostUi([{ current: () => whole.port, subscribe }], {
      members: [BUTTON],
      onFailure: reportFailure,
    });
    return { one, onFailure, whole, less };
  }

  it("hears of a failure on either once, and both lose the member", () => {
    for (const from of ["whole", "less"] as const) {
      const ports = pair();
      const { whole, less, onFailure } = ports;
      expect(less.port.controls?.ActionButton).toBe(Spare);
      ports[from].port.reportFailure?.(BUTTON, "Error: no");
      whole.port.reportFailure?.(BUTTON, "Error: no");
      less.port.reportFailure?.(BUTTON, "Error: no");
      expect(whole.port.controls?.ActionButton, from).toBeUndefined();
      expect(less.port.controls?.ActionButton, from).toBeUndefined();
      expect(whole.port.controls?.ToggleRow, from).toBe(Spare);
      expect(onFailure, from).toHaveBeenCalledTimes(1);
    }
  });

  it("gets a new member with it, over one subscription to the source", () => {
    const { one, whole, less } = pair();
    expect(one.listeners.size).toBe(1);
    expect([whole, less].map(({ port }) => port.controls?.ActionButton)).toEqual([Spare, Spare]);
    expect(one.reads).toEqual([BUTTON]);
    one.change({ [BUTTON]: Client });
    expect([whole, less].map(({ port }) => port.controls?.ActionButton)).toEqual([Client, Client]);
    less.stop();
    whole.stop();
    expect(one.listeners.size).toBe(0);
  });
});

// A look source that tells its listeners each new look.
function lookSource(first: ShClientLook) {
  let now = first;
  const listeners = new Set<(look: ShClientLook) => void>();
  const read = vi.fn(() => now);
  const subscribe = vi.fn((listener: (look: ShClientLook) => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  });
  const tell = (next: ShClientLook) => {
    now = next;
    for (const listener of [...listeners]) listener(next);
  };
  return { look: { read, subscribe }, read, subscribe, listeners, tell };
}

describe("A held client look", () => {
  it("reads and follows the look it holds", () => {
    const { look, tell } = lookSource({ text: "white" });
    const { source } = holdClientLook(look);
    const heard = vi.fn();
    source.subscribe(heard);
    tell({ text: "gray" });
    expect(heard).toHaveBeenCalledWith({ text: "gray" });
    expect(source.read()).toEqual({ text: "gray" });
  });

  it("ends every subscription at its stop, a root's left on screen included", () => {
    const { look, listeners } = lookSource({ text: "white" });
    const { source, stop } = holdClientLook(look);
    source.subscribe(noop);
    const { unmount } = render(<ShProvider pluginId="test-plugin" ui={{ clientLook: source }} />);
    expect(listeners.size).toBe(2);
    stop();
    expect(listeners.size).toBe(0);
    expect(unmount).not.toThrow();
  });

  it("ends one subscription once, whatever ends it", () => {
    const end = vi.fn();
    const { source, stop } = holdClientLook({ read: () => ({}), subscribe: () => end });
    const leave = source.subscribe(noop);
    leave();
    leave();
    stop();
    expect(end).toHaveBeenCalledTimes(1);
  });

  it("follows nothing for a listener that comes after its stop, and still reads", () => {
    const { look, subscribe } = lookSource({ text: "white" });
    const { source, stop } = holdClientLook(look);
    stop();
    source.subscribe(noop)();
    expect(subscribe).not.toHaveBeenCalled();
    expect(source.read()).toEqual({ text: "white" });
  });
});

describe("Pieces on a port made from sources", () => {
  const shown = (container: Element) =>
    container.querySelector("[data-piece]")?.getAttribute("data-piece");

  it.each(["given", "held"])("reads a %s look once for two roots on two ports", (kind) => {
    const { look, read } = lookSource({ text: "white" });
    const clientLook = kind === "held" ? holdClientLook(look).source : look;
    const ports = [1, 2].map(() => composeHostUi([], { members, clientLook }).port);
    render(
      <>
        <ShProvider pluginId="one" ui={ports[0]} />
        <ShProvider pluginId="two" ui={ports[1]} />
      </>,
    );
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("draws the spare member, then the client's, with the focus kept", async () => {
    const first = counted({});
    const spare = counted({ [BUTTON]: Spare });
    const { port } = composeHostUi([first.source, spare.source], { members });
    const { container } = render(withProvider(<ShButton onActivate={noop}>Check</ShButton>, port));
    expect(shown(container)).toBe("spare");
    container.querySelector<HTMLElement>("[data-piece]")?.focus();
    await act(async () => first.change({ [BUTTON]: Client }));
    expect(shown(container)).toBe("client");
    expect(document.activeElement?.getAttribute("data-piece")).toBe("client");
    expect(spare.reads).toEqual([BUTTON]);
  });

  it("draws the client's member once the focus leaves the library's piece", async () => {
    const first = counted({});
    const { port } = composeHostUi([first.source], { members });
    const { container } = render(withProvider(<ShButton onActivate={noop}>Check</ShButton>, port));
    const own = container.querySelector<HTMLElement>("button.sh-btn");
    own?.focus();
    await act(async () => first.change({ [BUTTON]: Client }));
    expect(document.activeElement).toBe(own);
    await act(async () => own?.blur());
    await vi.waitFor(() => expect(shown(container)).toBe("client"));
  });

  it("draws the library's piece in place of a member that throws", async () => {
    silenced();
    const Broken = () => {
      throw new Error("cannot draw");
    };
    const onFailure = vi.fn();
    const source = { current: () => ({ controls: { ActionButton: Broken } }) };
    const { port } = composeHostUi([source], { members, onFailure });
    const { container } = render(withProvider(<ShButton onActivate={noop}>Check</ShButton>, port));
    await act(async () => undefined);
    expect(container.querySelector("button.sh-btn")).not.toBeNull();
    expect(onFailure).toHaveBeenCalledWith(BUTTON, "Error: cannot draw");
  });
});
