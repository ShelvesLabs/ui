import { cloneElement } from "react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { ShDropdownChip, ShDropdownRow } from "../src";
import type { HostUiPort } from "../src";
import { click, key, render, withProvider } from "./helpers";

const sizes = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large", disabled: true },
  { value: "huge", label: "Huge" },
];

// A modal stack with no menu beside it, handing its close to the element it shows.
function stackOnly() {
  const shown: ReactElement[] = [];
  let open = false;
  const ui: HostUiPort = {
    dialogs: {
      open: (dialog: unknown) => {
        shown.push(dialog as ReactElement);
        open = true;
      },
    },
  };
  const draw = () =>
    render(
      cloneElement(shown[shown.length - 1], {
        closeModal: () => {
          open = false;
        },
      } as Record<string, unknown>),
    ).container;
  return { ui, shown, draw, isOpen: () => open };
}

const row = (onChange = vi.fn()) => (
  <ShDropdownRow
    label="Text size"
    menuTitle="Text size"
    options={sizes}
    value="medium"
    onChange={onChange}
  />
);

describe("A choice where the host has no menu", () => {
  it("opens the options in a dialog under the menu title, the current one focused", () => {
    const stack = stackOnly();
    const { container } = render(withProvider(row(), stack.ui));
    click(container.querySelector(".sh-row"));
    expect(stack.shown).toHaveLength(1);
    expect(container.querySelector("[role='listbox']")).toBeNull();
    const dialog = stack.draw();
    const title = dialog.querySelector(".sh-modal__title");
    expect(title?.textContent).toBe("Text size");
    expect(dialog.querySelector(".sh-modal")?.getAttribute("data-sh-size")).toBe("narrow");
    const options = Array.from(dialog.querySelectorAll<HTMLElement>("[role='option']"));
    expect(options.map((o) => o.textContent)).toEqual(["Small", "✓Medium", "Large", "Huge"]);
    expect(document.activeElement).toBe(options[1]);
    expect(options[2].getAttribute("aria-disabled")).toBe("true");
  });

  it("reports a pick once, closes and gives focus back to the row", () => {
    const stack = stackOnly();
    const onChange = vi.fn();
    const { container } = render(withProvider(row(onChange), stack.ui));
    const trigger = container.querySelector(".sh-row") as HTMLElement;
    trigger.focus();
    click(trigger);
    const dialog = stack.draw();
    click(dialog.querySelectorAll("[role='option']")[3]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith("huge");
    expect(stack.isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("closes on B with nothing picked, focus back on the row", () => {
    const stack = stackOnly();
    const onChange = vi.fn();
    const { container } = render(withProvider(row(onChange), stack.ui));
    const trigger = container.querySelector(".sh-row") as HTMLElement;
    trigger.focus();
    click(trigger);
    const dialog = stack.draw();
    key(dialog.querySelector("[role='option']"), "Escape");
    expect(onChange).not.toHaveBeenCalled();
    expect(stack.isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("opens a chip's options in the dialog too", () => {
    const stack = stackOnly();
    const { container } = render(
      withProvider(
        <ShDropdownChip menuTitle="Order by" options={sizes} value="small" onChange={vi.fn()} />,
        stack.ui,
      ),
    );
    click(container.querySelector(".sh-chip"));
    expect(stack.shown).toHaveLength(1);
    expect(container.querySelector("[role='listbox']")).toBeNull();
  });

  it("keeps the list under the row where the host has neither a menu nor a modal stack", () => {
    const { container } = render(withProvider(row(), {}));
    click(container.querySelector(".sh-row"));
    expect(container.querySelector("[role='listbox']")).not.toBeNull();
  });
});
