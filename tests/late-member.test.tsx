import { act, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ShButton,
  ShDropdownRow,
  ShRow,
  ShSection,
  ShSliderRow,
  ShTextField,
  ShToggleRow,
} from "../src";
import type { HostUiPort } from "../src";
import { click, pointer, render, withProvider } from "./helpers";
import type { Recorded } from "./helpers";

const noop = () => undefined;
const OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];

const PIECES: ReadonlyArray<[path: string, element: ReactElement, stop: string]> = [
  [
    "controls.ToggleRow",
    <ShToggleRow label="Wi-Fi" checked onChange={noop} />,
    ".sh-row[role='switch']",
  ],
  [
    "controls.SliderRow",
    <ShSliderRow label="Volume" value={4} min={0} max={10} onChange={noop} />,
    "[role='slider']",
  ],
  ["controls.ActionButton", <ShButton onActivate={noop}>Check now</ShButton>, "button.sh-btn"],
  [
    "choice.PickerRow",
    <ShDropdownRow label="Order" options={OPTIONS} value="b" menuTitle="Order" onChange={noop} />,
    ".sh-row[aria-haspopup]",
  ],
  [
    "controls.TextInput",
    <ShTextField id="name" label="Name" value="deck" onChange={noop} />,
    ".sh-input input",
  ],
];

// A port that gains the member at a path and, unless `silent`, tells of it.
function growing(silent = false) {
  const seen: Recorded[] = [];
  const Member = (p: Recorded) => {
    seen.push(p);
    return <div data-member="">{p.children as ReactNode}</div>;
  };
  let told: (() => void) | undefined;
  const ui = {
    subscribe: silent
      ? undefined
      : (listener: () => void) => {
          told = listener;
          return noop;
        },
  } as HostUiPort;
  const gain = (path: string) => {
    const [family, name] = path.split(".");
    Object.assign(ui, { [family]: { [name]: Member } });
    return act(async () => told?.());
  };
  return { ui, seen, gain };
}

const lent = (container: Element) => container.querySelector("[data-member]");
const settled = () => act(async () => new Promise((done) => setTimeout(done)));

describe("A member that joins while its piece is on screen", () => {
  it.each(PIECES)("%s waits for the focus to leave the piece", async (path, element, stop) => {
    const { ui, gain } = growing();
    const { container } = render(
      withProvider(
        <>
          {element}
          <button type="button" className="next" />
        </>,
        ui,
      ),
    );
    const own = container.querySelector<HTMLElement>(stop);
    act(() => own?.focus());
    await gain(path);
    expect(lent(container)).toBeNull();
    expect(document.activeElement).toBe(own);

    const next = container.querySelector<HTMLElement>(".next");
    act(() => next?.focus());
    await settled();
    expect(lent(container)).not.toBeNull();
    expect(document.activeElement).toBe(next);
  });

  it("waits for the gamepad focus of a stop the host's target drew", async () => {
    const { ui, gain } = growing();
    const FocusTarget = (p: Recorded) => (
      <div data-sh-held={p["data-sh-held"] as string} className={p.className as string}>
        {p.children as ReactNode}
      </div>
    );
    Object.assign(ui, { focus: { FocusTarget } });
    const { container } = render(withProvider(PIECES[0][1], ui));
    const stop = container.querySelector(".sh-row") as HTMLElement;
    stop.classList.add("sh-focus");
    await gain("controls.ToggleRow");
    expect(lent(container)).toBeNull();
    stop.classList.remove("sh-focus");
    act(() => void stop.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    await settled();
    expect(lent(container)).not.toBeNull();
  });

  it("waits at a caller's draw as it does at a notice", async () => {
    const { ui, gain } = growing(true);
    const { container, rerender } = render(withProvider(PIECES[2][1], ui));
    const own = container.querySelector<HTMLElement>("button.sh-btn");
    act(() => own?.focus());
    await gain("controls.ActionButton");
    rerender(withProvider(<ShButton onActivate={noop}>Check again</ShButton>, ui));
    expect(own?.textContent).toBe("Check again");
    act(() => own?.blur());
    await settled();
    expect(lent(container)?.textContent).toBe("Check again");
  });

  it("looks at the piece again at each draw, where no event tells that it was let go", async () => {
    const { ui, gain } = growing();
    const { container, rerender } = render(withProvider(PIECES[2][1], ui));
    const own = container.querySelector<HTMLElement>("button.sh-btn");
    own?.classList.add("gpfocus");
    await gain("controls.ActionButton");
    expect(lent(container)).toBeNull();
    own?.classList.remove("gpfocus");
    rerender(withProvider(<ShButton onActivate={noop}>Check again</ShButton>, ui));
    expect(lent(container)?.textContent).toBe("Check again");
  });

  it("runs a press by the form it began in, once, and shows the new value in the next", async () => {
    const { ui, seen, gain } = growing();
    const onChange = vi.fn();
    function Row() {
      const [on, setOn] = useState(false);
      return (
        <ShToggleRow
          label="Wi-Fi"
          checked={on}
          onChange={(next) => {
            onChange(next);
            setOn(next);
          }}
        />
      );
    }
    const { container } = render(withProvider(<Row />, ui));
    const own = container.querySelector<HTMLElement>(".sh-row");
    act(() => own?.focus());
    await gain("controls.ToggleRow");
    pointer(own, "pointerdown");
    pointer(own, "pointerup");
    click(own);
    await settled();
    expect(onChange.mock.calls).toEqual([[true]]);
    expect(lent(container)).toBeNull();
    act(() => own?.blur());
    await settled();
    expect(seen.map((p) => p.checked)).toEqual([true]);
  });

  it("waits for its own list to close", async () => {
    const { ui, gain } = growing();
    const { container } = render(withProvider(PIECES[3][1], ui));
    click(container.querySelector(".sh-row"));
    act(() => (document.activeElement as HTMLElement).blur());
    await gain("choice.PickerRow");
    expect(container.querySelector("[role='listbox']")).not.toBeNull();
    click(container.querySelectorAll("[role='option']")[1]);
    expect(container.querySelector("[role='listbox']")).toBeNull();
    act(() => (document.activeElement as HTMLElement).blur());
    await settled();
    expect(lent(container)).not.toBeNull();
  });

  it("stops waiting when the piece goes or the member does", async () => {
    const { ui, seen, gain } = growing();
    const { container, unmount } = render(withProvider(PIECES[2][1], ui));
    const own = container.querySelector<HTMLElement>("button.sh-btn");
    act(() => own?.focus());
    const added = vi.spyOn(document, "addEventListener");
    await gain("controls.ActionButton");
    act(() => own?.blur());
    unmount();
    await settled();
    expect(seen).toEqual([]);
    const signals = added.mock.calls.map(
      ([, , options]) => (options as { signal: AbortSignal }).signal,
    );
    expect(signals).toHaveLength(3);
    expect(signals.every((signal) => signal.aborted)).toBe(true);
    added.mockRestore();
  });

  it("never takes the place of a piece that holds the caller's content", async () => {
    const { ui, gain } = growing();
    const mounts = vi.fn();
    function Draft() {
      const [text] = useState(() => {
        mounts();
        return "kept";
      });
      return <span className="draft">{text}</span>;
    }
    const panel = (key: string) =>
      withProvider(
        <ShSection key={key} title="Network">
          <ShRow label="Name" control={<Draft />} />
        </ShSection>,
        ui,
      );
    const { container, rerender } = render(panel("first"));
    await gain("page.ControlGroup");
    await gain("controls.LabeledRow");
    rerender(panel("first"));
    expect(container.querySelector("section.sh-section .sh-row .draft")).not.toBeNull();
    expect(mounts).toHaveBeenCalledTimes(1);
    rerender(panel("second"));
    expect(container.querySelector("section.sh-section, .sh-row")).toBeNull();
    expect(container.querySelector("[data-member] .draft")).not.toBeNull();
  });
});
