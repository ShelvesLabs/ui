import { act, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as library from "../src";
import * as entry from "../src/inputs";
import {
  ShDurationField,
  ShFileRow,
  ShHoldButton,
  ShSecretField,
  ShSuggestSearch,
  readDuration,
} from "../src/inputs";
import type { ShFileAnswer } from "../src/inputs";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  pointer,
  press,
  render,
  withProvider,
} from "./helpers";
import type { Recorded } from "./helpers";

const noop = () => undefined;
const host = () => {
  const mock = createMockFocusable();
  return { ...mock, ui: { focus: { FocusTarget: mock.MockFocusable, buttonCodes: BUTTON_CODES } } };
};
const propsOf = (calls: Recorded[], name: string) =>
  calls.filter((c) => String(c.className).split(" ").includes(name)).pop() as Recorded;

afterEach(() => {
  vi.useRealTimers();
});

describe("Inputs", () => {
  it("offers its pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual([
      "ShDurationField",
      "ShFileRow",
      "ShHoldButton",
      "ShSecretField",
      "ShSuggestSearch",
      "readDuration",
    ]);
    for (const name of Object.keys(entry)) expect(name in library, name).toBe(false);
  });
});

describe("Secret field", () => {
  function Secret() {
    const [value, setValue] = useState("abc");
    return (
      <ShSecretField
        id="token"
        label="Token"
        description="From your account page"
        value={value}
        onChange={setValue}
        showLabel="Show token"
        hideLabel="Hide token"
      />
    );
  }

  it("keeps the text hidden until its button shows it, and hides it again", () => {
    const { container } = render(withProvider(<Secret />));
    const input = container.querySelector("input") as HTMLInputElement;
    const button = container.querySelector(".sh-circle-btn") as HTMLElement;
    expect(input.type).toBe("password");
    expect(input.autocomplete).toBe("off");
    expect(input.getAttribute("aria-describedby")).toBe("token-desc");
    expect(button.getAttribute("aria-label")).toBe("Show token");
    click(button);
    expect(input.type).toBe("text");
    expect(button.getAttribute("aria-label")).toBe("Hide token");
    click(button);
    expect(input.type).toBe("password");
  });

  it("shows the text with X on the box through the host, with its footer text", () => {
    const { calls, ui } = host();
    const { container } = render(withProvider(<Secret />, ui));
    const box = propsOf(calls, "sh-secret__box");
    expect(box.onSecondaryActionDescription).toBe("Show token");
    act(() => (box.onSecondaryButton as () => void)());
    expect((container.querySelector("input") as HTMLInputElement).type).toBe("text");
    expect(propsOf(calls, "sh-secret__box").onSecondaryActionDescription).toBe("Hide token");
  });
});

describe("Duration field", () => {
  it("reads the parts from the smallest unit shown up", () => {
    expect(readDuration("90")).toBe(5400);
    expect(readDuration("1:30")).toBe(5400);
    expect(readDuration("1:30", true)).toBe(90);
    expect(readDuration("2:00:05", true)).toBe(7205);
    for (const bad of ["", "1:60", "1:2:3", "a", "-5", "1.5"])
      expect(readDuration(bad), bad).toBe(undefined);
  });

  function Duration(p: { seconds?: boolean; max?: number; start?: number }) {
    const [value, setValue] = useState(p.start ?? 3600);
    return (
      <ShDurationField
        id="limit"
        label="Session limit"
        value={value}
        onChange={setValue}
        seconds={p.seconds}
        max={p.max}
        step={1800}
      />
    );
  }

  it("writes h:mm or h:mm:ss and, while edited, moves within zero and the most", () => {
    const { container } = render(withProvider(<Duration max={5400} />));
    const box = container.querySelector(".sh-stepped") as HTMLElement;
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("1:00");
    key(box, "Enter");
    key(box, "ArrowRight");
    expect(input.value).toBe("1:30");
    key(box, "ArrowRight");
    expect(input.value).toBe("1:30");
    key(box, "ArrowLeft");
    key(box, "ArrowLeft");
    key(box, "ArrowLeft");
    expect(input.value).toBe("0:00");
    key(box, "Escape");
    expect(key(box, "ArrowLeft").defaultPrevented).toBe(false);
    const { container: other } = render(withProvider(<Duration seconds start={3725} />));
    expect((other.querySelector("input") as HTMLInputElement).value).toBe("1:02:05");
  });
});

describe("Suggest search", () => {
  const SUGGESTIONS = [
    { id: "hades", label: "Hades", detail: "Installed" },
    { id: "hollow", label: "Hollow Knight" },
  ];

  function Search(p: { onPick: (id: string) => void; value?: string }) {
    const [value, setValue] = useState(p.value ?? "h");
    return (
      <ShSuggestSearch
        label="Search games"
        value={value}
        onChange={setValue}
        suggestions={value ? SUGGESTIONS : []}
        onPick={p.onPick}
        listLabel="Suggestions"
      />
    );
  }

  it("lists the suggestions under the field while there is text, and picks one with A", () => {
    const onPick = vi.fn();
    const { container } = render(withProvider(<Search onPick={onPick} />));
    const list = container.querySelector("[role='listbox']") as HTMLElement;
    expect(list.getAttribute("aria-label")).toBe("Suggestions");
    const options = Array.from(list.querySelectorAll<HTMLElement>("[role='option']"));
    expect(options.map((o) => o.textContent)).toEqual(["HadesInstalled", "Hollow Knight"]);
    key(options[1], "Enter");
    expect(onPick).toHaveBeenCalledWith("hollow");
    const { container: empty } = render(withProvider(<Search onPick={onPick} value=" " />));
    expect(empty.querySelector("[role='listbox']")).toBeNull();
  });

  it("goes back to the field with B on a suggestion", () => {
    const { container } = render(withProvider(<Search onPick={noop} />));
    const option = container.querySelector("[role='option']") as HTMLElement;
    option.focus();
    key(option, "Escape");
    expect(document.activeElement).toBe(container.querySelector(".sh-search__field"));
  });
});

describe("File row", () => {
  const TEXTS = {
    button: "Open",
    busy: "Opening…",
    none: "No file chosen",
    failed: "Could not open",
  };

  function answering() {
    let settle: (answer: ShFileAnswer) => void = noop;
    const pick = vi.fn(() => new Promise<ShFileAnswer>((resolve) => (settle = resolve)));
    return { pick, answer: (a: ShFileAnswer) => act(async () => settle(a)) };
  }

  it("asks once at a time and shows the chosen name, keeping it when the picker closes", async () => {
    const { pick, answer } = answering();
    const { container } = render(
      withProvider(<ShFileRow label="Backup" pick={pick} texts={TEXTS} />),
    );
    const button = () => container.querySelector(".sh-btn") as HTMLElement;
    const line = () => container.querySelector("[role='status']")?.textContent;
    expect(line()).toBe("No file chosen");
    click(button());
    expect(button().textContent).toBe("Opening…");
    click(button());
    expect(pick).toHaveBeenCalledTimes(1);
    await answer({ ok: true, name: "shelves.json" });
    expect(line()).toBe("shelves.json");
    click(button());
    await answer({ ok: false, reason: "cancelled" });
    expect(line()).toBe("shelves.json");
    expect(button().textContent).toBe("Open");
  });

  it("says why it failed, with the host's message or its own, marked by shape", async () => {
    const { pick, answer } = answering();
    const { container } = render(
      withProvider(<ShFileRow label="Backup" name="old.json" pick={pick} texts={TEXTS} />),
    );
    expect(container.querySelector("[role='status']")?.textContent).toBe("old.json");
    click(container.querySelector(".sh-btn"));
    await answer({ ok: false, reason: "too-large", message: "The file is over 8 MiB" });
    const failed = container.querySelector(".sh-file-row__failed") as HTMLElement;
    expect(failed.textContent).toBe("✗ The file is over 8 MiB");
    expect(failed.querySelector("[aria-hidden='true']")?.textContent).toBe("✗ ");
    click(container.querySelector(".sh-btn"));
    await act(async () => undefined);
    await answer({ ok: false, reason: "failed" });
    expect(container.querySelector(".sh-file-row__failed")?.textContent).toBe("✗ Could not open");
  });
});

describe("Hold button", () => {
  it("confirms only once A has been held for its time, once per hold", () => {
    vi.useFakeTimers();
    const onConfirm = vi.fn();
    const { calls, ui } = host();
    render(
      withProvider(
        <ShHoldButton onConfirm={onConfirm} holdMs={800} okLabel="Hold to delete" variant="danger">
          Delete
        </ShHoldButton>,
        ui,
      ),
    );
    const button = () => propsOf(calls, "sh-hold");
    expect(button().onOKActionDescription).toBe("Hold to delete");
    const down = () =>
      act(() => (button().onButtonDown as (e: unknown) => boolean)(press(BUTTON_CODES.OK).event));
    const up = () =>
      act(() => (button().onButtonUp as (e: unknown) => void)(press(BUTTON_CODES.OK).event));
    down();
    expect(button()["data-sh-hold"]).toBe("held");
    act(() => vi.advanceTimersByTime(500));
    up();
    act(() => vi.advanceTimersByTime(1000));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(button()["data-sh-hold"]).toBeUndefined();
    down();
    act(() => vi.advanceTimersByTime(800));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(button()["data-sh-hold"]).toBe("done");
    down();
    act(() => vi.advanceTimersByTime(2000));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    up();
    expect(button()["data-sh-hold"]).toBeUndefined();
  });

  it("holds with Enter and a pointer in the fallback, and never by a click alone", () => {
    vi.useFakeTimers();
    const onConfirm = vi.fn();
    const { container } = render(
      withProvider(<ShHoldButton onConfirm={onConfirm}>Reset</ShHoldButton>),
    );
    const button = container.querySelector(".sh-hold") as HTMLElement;
    expect(button.getAttribute("role")).toBe("button");
    expect(button.tabIndex).toBe(0);
    expect(button.style.getPropertyValue("--sh-hold-ms")).toBe("1000ms");
    click(button);
    key(button, "Enter");
    key(button, "Enter", { repeat: true });
    act(() => vi.advanceTimersByTime(999));
    act(() => button.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", bubbles: true })));
    act(() => vi.advanceTimersByTime(1000));
    expect(onConfirm).not.toHaveBeenCalled();
    pointer(button, "pointerdown", { button: 0 });
    act(() => vi.advanceTimersByTime(1000));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("clears its timer when it goes mid-hold", () => {
    vi.useFakeTimers();
    const onConfirm = vi.fn();
    const { container, unmount } = render(
      withProvider(<ShHoldButton onConfirm={onConfirm}>Reset</ShHoldButton>),
    );
    key(container.querySelector(".sh-hold"), " ");
    unmount();
    act(() => vi.advanceTimersByTime(2000));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
