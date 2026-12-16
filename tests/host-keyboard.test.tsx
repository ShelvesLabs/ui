import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ShComposer } from "../src/conversations";
import { ShDeclaredSetting, ShTextBox, ShTextField } from "../src";
import type {
  HostKeyboardInput,
  HostKeyboardOpening,
  HostUiPort,
  ShDeclaredField,
  ShSettingValue,
  ShSettingsPort,
  ShSettingsSnapshot,
} from "../src";
import { click, render, withProvider } from "./helpers";

// A host keyboard that hands its keys over, keeping what it was opened with; `close` tells the
// field it closed, as the client does.
function handingKeyboard(opens = true) {
  const heard: { input?: HostKeyboardInput } = {};
  const close = vi.fn(() => heard.input?.onClose?.());
  const open = vi.fn((_: Element, input: HostKeyboardInput): HostKeyboardOpening => {
    heard.input = input;
    return opens ? { ok: true, close } : { ok: false };
  });
  const show = vi.fn();
  const ui: HostUiPort = { keyboard: { open, show } };
  const keys = (...pressed: string[]) => {
    for (const k of pressed) act(() => heard.input?.onKey(k));
  };
  const enter = () => act(() => heard.input?.onEnter?.());
  return { ui, open, close, show, keys, enter };
}

function Name(p: { initial: string; onSubmit?: (value: string) => void }) {
  const [value, setValue] = useState(p.initial);
  return <ShTextField id="name" label="Name" value={value} onChange={setValue} {...p} />;
}

const limit: ShDeclaredField = { id: "limit", type: "number", label: "Limit", default: 10 };

// A settings port that keeps each write and tells its listeners.
function writes(initial: ShSettingValue) {
  const seen: ShSettingValue[] = [];
  const listeners = new Set<(s: ShSettingsSnapshot) => void>();
  let values: ShSettingsSnapshot = { limit: initial };
  const port: ShSettingsPort = {
    get: () => values,
    set(_, next) {
      seen.push(next);
      values = { limit: next };
      for (const l of listeners) l(values);
      return { status: "ok" };
    },
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
  return { port, seen };
}

describe("Host keyboard with its keys handed over", () => {
  it("writes the keys into the field at its caret, leaving the input unfocused", () => {
    const kb = handingKeyboard();
    const submitted = vi.fn();
    const { container } = render(withProvider(<Name initial="xy" onSubmit={submitted} />, kb.ui));
    const input = container.querySelector("input") as HTMLInputElement;
    act(() => input.focus());
    input.setSelectionRange(1, 1);
    click(container.querySelector(".sh-input"));
    expect(kb.open).toHaveBeenCalledExactlyOnceWith(input, expect.anything());
    expect(document.activeElement).not.toBe(input);
    expect(kb.show).not.toHaveBeenCalled();
    kb.keys("a", "😀");
    expect(input.value).toBe("xa😀y");
    kb.keys("Backspace", "Backspace", "Shift", "Backspace", "Backspace");
    expect(input.value).toBe("y");
    kb.enter();
    expect(submitted).toHaveBeenCalledExactlyOnceWith("y");
  });

  it("puts a number input's keys at the end and writes the draft once it closes", () => {
    const kb = handingKeyboard();
    const { port, seen } = writes(10);
    const { container } = render(
      withProvider(<ShDeclaredSetting field={limit} port={port} />, kb.ui),
    );
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.type).toBe("number");
    click(container.querySelector(".sh-input"));
    kb.keys("5", "Backspace", "7");
    expect(input.value).toBe("107");
    expect(seen).toEqual([]);
    act(() => kb.close());
    expect(seen).toEqual([107]);
  });

  it("writes the draft on Enter, then starts a new one from the value", () => {
    const kb = handingKeyboard();
    const { port, seen } = writes(10);
    const { container } = render(
      withProvider(<ShDeclaredSetting field={limit} port={port} />, kb.ui),
    );
    click(container.querySelector(".sh-input"));
    kb.keys("0");
    kb.enter();
    kb.keys("1");
    expect(seen).toEqual([100]);
    expect((container.querySelector("input") as HTMLInputElement).value).toBe("1001");
  });

  it("takes Enter as a new line in a text box, and as a send in the composer", () => {
    const kb = handingKeyboard();
    function Notes() {
      const [value, setValue] = useState("");
      return <ShTextBox label="Notes" value={value} onChange={setValue} />;
    }
    const box = render(withProvider(<Notes />, kb.ui)).container;
    click(box.querySelector(".sh-textbox"));
    kb.keys("a");
    kb.enter();
    expect(box.querySelector("textarea")?.value).toBe("a\n");

    const sent = vi.fn();
    function Message() {
      const [value, setValue] = useState("h");
      return (
        <ShComposer
          label="Message"
          sendLabel="Send"
          maxLength={2}
          value={value}
          onChange={setValue}
          onSend={sent}
        />
      );
    }
    const composer = render(withProvider(<Message />, kb.ui)).container;
    click(composer.querySelector(".sh-composer__box"));
    kb.keys("i", "!");
    kb.enter();
    expect(sent).toHaveBeenCalledExactlyOnceWith("hi");
  });

  it("gives the input the caret and the plain keyboard when the host's refuses", () => {
    const kb = handingKeyboard(false);
    const { container } = render(withProvider(<Name initial="" />, kb.ui));
    click(container.querySelector(".sh-input"));
    const input = container.querySelector("input");
    expect(document.activeElement).toBe(input);
    expect(kb.show).toHaveBeenCalledExactlyOnceWith(input);
  });

  it("closes the keyboard opened before, and closes it with the field", () => {
    const kb = handingKeyboard();
    const { port, seen } = writes(10);
    const { container, unmount } = render(
      withProvider(<ShDeclaredSetting field={limit} port={port} />, kb.ui),
    );
    click(container.querySelector(".sh-input"));
    click(container.querySelector(".sh-input"));
    expect(kb.open).toHaveBeenCalledTimes(2);
    expect(kb.close).toHaveBeenCalledOnce();
    kb.keys("5");
    unmount();
    expect(kb.close).toHaveBeenCalledTimes(2);
    expect(seen).toEqual([]);
  });
});
