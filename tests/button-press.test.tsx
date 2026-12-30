import { act } from "react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ShButton } from "../src";
import type { HostUiPort, ShButtonProps } from "../src";
import { click, createMockFocusable, key, render, withProvider } from "./helpers";

// The client's button runs one callback for A and for a tap, and none while disabled.
function ClientButton(p: { onClick(): void; disabled?: boolean; children?: ReactNode }) {
  const run = () => {
    if (!p.disabled) p.onClick();
  };
  return (
    <div data-member="" data-tap="" onClick={run} onKeyDown={(e) => e.key === "Enter" && run()}>
      {p.children}
    </div>
  );
}

type Press = (container: HTMLElement) => void;

const { MockFocusable, calls } = createMockFocusable();
const activate: Press = () => act(() => (calls[calls.length - 1]?.onActivate as () => void)());

const FORMS: Array<[form: string, ui: HostUiPort, ok: Press, tap: Press]> = [
  [
    "the plain button",
    {},
    // A native button turns Enter into a click by itself.
    (container) => click(container.querySelector("button")),
    (container) => click(container.querySelector("button")),
  ],
  [
    "the button in the host's focus target",
    { focus: { FocusTarget: MockFocusable } },
    activate,
    (container) => click(container.querySelector(".sh-btn")),
  ],
  [
    "the client's button",
    { controls: { ActionButton: ClientButton } },
    (container) => key(container.querySelector("[data-member]"), "Enter"),
    (container) => click(container.querySelector("[data-member]")),
  ],
];

describe.each(FORMS)("a press on %s", (_form, ui, ok, tap) => {
  const button = (extra: Partial<ShButtonProps> = {}) => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <ShButton onActivate={onActivate} {...extra}>
          Check now
        </ShButton>,
        ui,
      ),
    );
    return { container, onActivate };
  };

  it("runs the action once for A and once for a tap", () => {
    const { container, onActivate } = button();
    ok(container);
    expect(onActivate).toHaveBeenCalledTimes(1);
    tap(container);
    expect(onActivate).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["disabled", { disabled: true }],
    ["busy", { busy: "Checking" }],
  ])("runs nothing while %s", (_state, extra) => {
    const { container, onActivate } = button(extra);
    ok(container);
    tap(container);
    expect(onActivate).not.toHaveBeenCalled();
  });
});
