import { act, cloneElement, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ShButton,
  ShChip,
  ShConfirm,
  ShModal,
  ShSearchField,
  ShToggleRow,
  useShModal,
} from "../src";
import type { HostUiPort } from "../src";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  press,
  render,
  withProvider,
} from "./helpers";
import type { Recorded } from "./helpers";

interface Answers {
  onDone: () => void;
  onCancel: () => void;
}

// A dialog of three switches, the second under the first, with a preview after them.
function Look({ onDone, onCancel, closeModal }: Answers & { closeModal?: () => void }) {
  const [on, setOn] = useState({ look: true, colors: true, row: true });
  const flip = (name: keyof typeof on) => (next: boolean) => setOn({ ...on, [name]: next });
  const finish = (answer: () => void) => () => {
    answer();
    closeModal?.();
  };
  return (
    <ShModal
      title="Look"
      description="Until Sunday"
      onCancel={onCancel}
      closeModal={closeModal}
      actions={
        <>
          <ShButton shape="wide" onActivate={finish(onCancel)}>
            Cancel
          </ShButton>
          <ShButton shape="wide" variant="primary" onActivate={finish(onDone)}>
            Done
          </ShButton>
        </>
      }
    >
      <ShToggleRow label="Look" checked={on.look} onChange={flip("look")} autoFocus>
        <ShToggleRow label="Colors" checked={on.colors} onChange={flip("colors")} />
      </ShToggleRow>
      <ShToggleRow label="Row" checked={on.row} onChange={flip("row")} />
      <div data-preview="" aria-hidden="true">
        <span>{on.colors ? "In color" : "Plain"}</span>
      </div>
    </ShModal>
  );
}

function Opener(answers: Answers) {
  const [open, setOpen] = useState(false);
  const show = useShModal();
  const close = (answer: () => void) => () => {
    answer();
    setOpen(false);
  };
  return (
    <>
      <button type="button" data-opener="" onClick={() => setOpen(!show(<Look {...answers} />))} />
      {open ? <Look onDone={close(answers.onDone)} onCancel={close(answers.onCancel)} /> : null}
    </>
  );
}

const answers = () => ({ onDone: vi.fn(), onCancel: vi.fn() });
const switches = (container: Element) =>
  Array.from(container.querySelectorAll("[role='switch']"), (el) => el.textContent);
const focused = () => document.activeElement?.closest("[role='switch']")?.textContent;

const Frame = (props: { children?: ReactNode }) => <div data-frame="">{props.children}</div>;

// Opens the dialog on a stack that shows what it is given and takes it off when it closes.
function onStack(ui: HostUiPort = {}) {
  const shown: ReactElement[] = [];
  const said = answers();
  const open = (dialog: unknown) => void shown.push(dialog as ReactElement);
  const page = render(
    withProvider(<Opener {...said} />, { ...ui, dialogs: { ...ui.dialogs, open } }),
  );
  click(page.container.querySelector("[data-opener]"));
  const closeModal = vi.fn();
  const { container } = render(cloneElement(shown[0], { closeModal } as Record<string, unknown>));
  return { container, closeModal, ...said };
}

describe("A dialog of nested switches", () => {
  it("opens in place on its first switch and gives the focus back to its button", () => {
    const said = answers();
    const { container } = render(withProvider(<Opener {...said} />));
    const opener = container.querySelector("[data-opener]") as HTMLElement;
    const dialog = () => container.querySelector(".sh-modal");
    for (const [times, close] of [
      () => key(document.activeElement, "Escape"),
      () => click(container.querySelector(".sh-modal__actions .sh-btn")),
    ].entries()) {
      act(() => opener.focus());
      click(opener);
      expect(focused()).toBe("Look");
      close();
      expect(dialog()).toBeNull();
      expect(document.activeElement).toBe(opener);
      expect(said.onCancel).toHaveBeenCalledTimes(times + 1);
    }
    expect(said.onDone).not.toHaveBeenCalled();
  });

  it.each([
    ["alone", undefined],
    ["in the host's frame", Frame],
  ])("opens on the host's stack on its first switch, %s", (_, DialogFrame) => {
    const { container, closeModal, onCancel } = onStack({ dialogs: { DialogFrame } });
    expect(container.querySelector("[data-frame]") !== null).toBe(DialogFrame !== undefined);
    expect(focused()).toBe("Look");
    key(document.activeElement, "Escape");
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(closeModal).toHaveBeenCalledTimes(1);
  });

  it("leaves Escape to a control inside that takes it", () => {
    const onCancel = vi.fn();
    const onRemove = vi.fn();
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <ShModal title="Tags" onCancel={onCancel}>
          <ShChip label="Racing" onRemove={onRemove} removeLabel="Remove Racing" />
          <ShSearchField label="Search" value="ra" onChange={onChange} />
        </ShModal>,
      ),
    );
    key(container.querySelector(".sh-chip"), "Escape");
    key(container.querySelector("input"), "Escape");
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("");
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("cancels a confirm from its buttons", () => {
    const onCancel = vi.fn();
    const { container } = render(
      withProvider(
        <ShConfirm
          title="Remove?"
          confirmLabel="Remove"
          cancelLabel="Keep"
          onConfirm={() => undefined}
          onCancel={onCancel}
        />,
      ),
    );
    key(container.querySelector(".sh-confirm .sh-btn"), "Escape");
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("cancels once by B through the host", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const { closeModal, onCancel } = onStack({
      focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
    });
    const dialog = calls.filter((c) => c.className === "sh-modal").pop() as Recorded;
    act(() => (dialog.onCancelButton as (e: unknown) => void)(press(BUTTON_CODES.CANCEL).event));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(closeModal).toHaveBeenCalledTimes(1);
  });

  it("shows the second switch one level in, only while the first is on", () => {
    const { container } = onStack();
    expect(switches(container)).toEqual(["Look", "Colors", "Row"]);
    const colors = container.querySelectorAll("[role='switch']")[1];
    expect(colors.getAttribute("data-sh-indent")).toBe("1");
    click(container.querySelector("[role='switch']"));
    expect(switches(container)).toEqual(["Look", "Row"]);
    expect(focused()).toBe("Look");
  });

  it("keeps the preview out of the stops and the names", () => {
    const { container } = onStack();
    const preview = container.querySelector("[data-preview]") as HTMLElement;
    expect(preview.querySelector("[tabindex], button, a, input")).toBeNull();
    expect(preview.closest("[aria-hidden='true']")).toBe(preview);
    expect(preview.parentElement?.className).toBe("sh-modal__body");
    expect(container.querySelectorAll(".sh-modal__actions .sh-btn")).toHaveLength(2);
  });
});
