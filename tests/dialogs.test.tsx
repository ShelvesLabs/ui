import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { describe, expect, it, vi } from "vitest";
import { ShButton, ShConfirm, ShModal, ShProvider, useShConfirm, useShModal } from "../src";
import type { HostUiPort } from "../src";
import {
  Caught,
  caughtIn,
  click,
  key,
  otherDocument,
  recordListeners,
  render,
  silenced,
  stylesIn,
  withProvider,
} from "./helpers";

const base = { title: "Install Clock Overlay?", confirmLabel: "Install", cancelLabel: "Cancel" };

describe("Dialogs", () => {
  it("draws its own dialog when the host has no confirm prompt", () => {
    const onConfirm = vi.fn();
    const { container } = render(
      <ShProvider pluginId="example">
        <ShConfirm {...base} onConfirm={onConfirm} />
      </ShProvider>,
    );
    const dialog = container.querySelector("[role='dialog']");
    const titleId = dialog?.getAttribute("aria-labelledby");
    expect(titleId && container.querySelector(`[id='${titleId}']`)?.textContent).toBe(
      "Install Clock Overlay?",
    );
    const buttons = container.querySelectorAll(".sh-confirm__actions button");
    expect(Array.from(buttons).map((b) => b.textContent)).toEqual(["Cancel", "Install"]);
    expect(Array.from(buttons).every((b) => b.getAttribute("data-sh-shape") === "wide")).toBe(true);
    click(buttons[1]);
    expect(onConfirm).toHaveBeenCalled();
  });

  it("delegates to the host confirm prompt with Steam's prop names", () => {
    const seen: Record<string, unknown>[] = [];
    const ConfirmPrompt = (props: Record<string, unknown>) => {
      seen.push(props);
      return null;
    };
    render(
      <ShProvider pluginId="example" ui={{ dialogs: { ConfirmPrompt } }}>
        <ShConfirm {...base} destructive onConfirm={() => undefined} />
      </ShProvider>,
    );
    expect(seen[0]).toMatchObject({
      strTitle: "Install Clock Overlay?",
      strOKButtonText: "Install",
      strCancelButtonText: "Cancel",
      bDestructiveWarning: true,
    });
  });

  it("draws a middle button, a danger confirm, and closes after each", () => {
    const calls: string[] = [];
    const { container } = render(
      withProvider(
        <ShConfirm
          {...base}
          destructive
          middle={{ label: "Details", onActivate: () => calls.push("middle") }}
          onConfirm={() => calls.push("confirm")}
          closeModal={() => calls.push("close")}
        />,
      ),
    );
    const buttons = Array.from(container.querySelectorAll(".sh-confirm__actions button"));
    expect(buttons.map((b) => b.textContent)).toEqual(["Cancel", "Details", "Install"]);
    expect(buttons[2].getAttribute("data-sh-variant")).toBe("danger");
    click(buttons[1]);
    click(buttons[2]);
    expect(calls).toEqual(["middle", "close", "confirm", "close"]);
  });

  it("renders a labeled modal and cancels then closes on B / Escape", () => {
    const calls: string[] = [];
    const { container } = render(
      withProvider(
        <ShModal
          title="Add rule"
          description="65 types in 6 groups"
          onCancel={() => calls.push("cancel")}
          closeModal={() => calls.push("close")}
          size="wide"
          actions={
            <ShButton shape="wide" onActivate={() => undefined}>
              Cancel
            </ShButton>
          }
        >
          <p>list</p>
        </ShModal>,
      ),
    );
    const dialog = container.querySelector("[role='dialog']");
    const titleId = dialog?.getAttribute("aria-labelledby");
    expect(titleId && container.querySelector(`[id='${titleId}']`)?.textContent).toBe("Add rule");
    expect(container.querySelector(".sh-modal__desc")?.textContent).toBe("65 types in 6 groups");
    expect(container.querySelector(".sh-modal__body p")?.textContent).toBe("list");
    expect(dialog?.getAttribute("data-sh-size")).toBe("wide");
    expect(
      container.querySelector(".sh-modal__actions button")?.getAttribute("data-sh-shape"),
    ).toBe("wide");
    key(dialog, "Escape");
    expect(calls).toEqual(["cancel", "close"]);
  });

  it("opens a modal through dialogs.open, or reports the host has none", () => {
    const show = vi.fn();
    const results: boolean[] = [];
    function Opener() {
      const open = useShModal();
      return (
        <ShButton onActivate={() => results.push(open(<ShModal title="Rename" />))}>Open</ShButton>
      );
    }
    const a = render(
      <ShProvider pluginId="p" ui={{ dialogs: { open: show } }}>
        <Opener />
      </ShProvider>,
    );
    click(a.container.querySelector("button"));
    const b = render(
      <ShProvider pluginId="p">
        <Opener />
      </ShProvider>,
    );
    click(b.container.querySelector("button"));
    expect(results).toEqual([true, false]);
    const shown = render(show.mock.calls[0][0]);
    expect(shown.container.querySelector("[data-sh-plugin='p'] [role='dialog']")).not.toBeNull();
  });

  it("hands the host prompt the description, middle button and every callback", () => {
    const seen: Record<string, unknown>[] = [];
    const ConfirmPrompt = (props: Record<string, unknown>) => {
      seen.push(props);
      return null;
    };
    const middle = { label: "Details", onActivate: vi.fn() };
    const [onConfirm, onCancel, closeModal] = [vi.fn(), vi.fn(), vi.fn()];
    render(
      <ShProvider pluginId="example" ui={{ dialogs: { ConfirmPrompt } }}>
        <ShConfirm
          {...base}
          description="It adds a plugin."
          middle={middle}
          onConfirm={onConfirm}
          onCancel={onCancel}
          closeModal={closeModal}
        />
      </ShProvider>,
    );
    expect(seen[0]).toMatchObject({
      strDescription: "It adds a plugin.",
      strMiddleButtonText: "Details",
      onMiddleButton: middle.onActivate,
      onOK: onConfirm,
      onCancel,
      closeModal,
    });
  });

  it("runs cancel then close on Escape in the in-place confirm", () => {
    const calls: string[] = [];
    const { container } = render(
      withProvider(
        <ShConfirm
          {...base}
          description="Body"
          onConfirm={() => undefined}
          onCancel={() => calls.push("cancel")}
          closeModal={() => calls.push("close")}
        />,
      ),
    );
    expect(container.querySelector(".sh-confirm__body")?.textContent).toBe("Body");
    key(container.querySelector("[role='dialog']"), "Escape");
    expect(calls).toEqual(["cancel", "close"]);
  });

  it("opens a confirm through the host, or reports it has no opener", () => {
    const show = vi.fn();
    const results: boolean[] = [];
    function Opener() {
      const open = useShConfirm();
      return (
        <ShButton onActivate={() => results.push(open({ ...base, onConfirm: vi.fn() }))}>
          Open
        </ShButton>
      );
    }
    const withOpener = render(
      <ShProvider pluginId="p" ui={{ dialogs: { open: show } }}>
        <Opener />
      </ShProvider>,
    );
    click(withOpener.container.querySelector("button"));
    const without = render(
      <ShProvider pluginId="p">
        <Opener />
      </ShProvider>,
    );
    click(without.container.querySelector("button"));
    expect(results).toEqual([true, false]);
    const shown = render(show.mock.calls[0][0]);
    expect(shown.container.querySelector("[data-sh-plugin='p'] [role='dialog']")).not.toBeNull();
  });

  it("wraps a modal in the host's frame with a plugin root of its own", () => {
    const frames: Record<string, unknown>[] = [];
    const DialogFrame = (props: { children?: React.ReactNode } & Record<string, unknown>) => {
      frames.push(props);
      return <div data-frame="">{props.children}</div>;
    };
    const [onCancel, closeModal] = [vi.fn(), vi.fn()];
    const { container } = render(
      <ShProvider
        pluginId="game-notes"
        input="pointer"
        density="compact"
        ui={{ dialogs: { DialogFrame } }}
      >
        <ShModal title="Rename" onCancel={onCancel} closeModal={closeModal} />
      </ShProvider>,
    );
    expect(frames[0]).toMatchObject({ onCancel, closeModal });
    const root = container.querySelector("[data-frame] > .sh-root");
    expect(root?.getAttribute("data-sh-plugin")).toBe("game-notes");
    expect(root?.getAttribute("data-sh-input")).toBe("pointer");
    expect(root?.getAttribute("data-sh-surface")).toBe("modal");
    expect(root?.getAttribute("data-sh-density")).toBe("compact");
    expect(root?.querySelector("[role='dialog']")).not.toBeNull();
  });

  it("holds the opening root's stylesheet where the host's frame draws the modal", () => {
    const main = otherDocument();
    const DialogFrame = (props: { children?: ReactNode }) =>
      createPortal(props.children, main.container);
    const { unmount } = render(
      <ShProvider pluginId="game-notes" css=".x{}" ui={{ dialogs: { DialogFrame } }}>
        <ShModal title="Rename" />
      </ShProvider>,
    );
    expect(main.container.querySelector(".sh-root [role='dialog']")).not.toBeNull();
    expect(stylesIn(main.doc)).toEqual([".x{}"]);
    unmount();
    expect(stylesIn(main.doc)).toEqual([]);
  });

  it("adds no listener on the document or the window", () => {
    const listeners = recordListeners();
    try {
      const confirm = render(withProvider(<ShConfirm {...base} onConfirm={() => undefined} />));
      const modal = render(withProvider(<ShModal title="Rename">body</ShModal>));
      key(modal.container.querySelector("[role='dialog']"), "Escape");
      confirm.unmount();
      modal.unmount();
      expect(listeners.added).toEqual([]);
    } finally {
      listeners.restore();
    }
  });
});

describe("A frame or a prompt that throws", () => {
  // The host's frame and prompt, each throwing while `broken.now`. The report takes the member off
  // the port, as a host does.
  function host(now: boolean) {
    const broken = { now };
    const member = (name: string) => (props: { children?: ReactNode }) => {
      if (broken.now) throw new Error(`no ${name}`);
      return <div data-host={name}>{props.children}</div>;
    };
    const dialogs: Record<string, unknown> = {
      DialogFrame: member("frame"),
      ConfirmPrompt: member("prompt"),
    };
    const reportFailure = vi.fn((path: string) => void delete dialogs[path.split(".")[1]]);
    const ui: HostUiPort = { dialogs, reportFailure };
    return { broken, ui, reportFailure };
  }

  it.each([
    ["at its first draw", true],
    ["at an update", false],
  ])("leaves the modal's dialog in a root of its own when the frame throws %s", (_, first) => {
    silenced();
    const { broken, ui, reportFailure } = host(first);
    const [onCancel, closeModal] = [vi.fn(), vi.fn()];
    const page = () => (
      <ShProvider pluginId="game-notes" input="pointer" ui={ui}>
        <ShModal title="Rename" onCancel={onCancel} closeModal={closeModal}>
          <input data-field="" defaultValue="typed" />
        </ShModal>
        <p data-rest="">the rest</p>
      </ShProvider>
    );
    const { container, rerender } = render(page());
    if (!first) {
      const field = container.querySelector("[data-host='frame'] [data-field]") as HTMLElement;
      field.focus();
      broken.now = true;
      rerender(page());
      expect(document.activeElement).toBe(document.body);
    }
    expect(container.querySelector("[data-host]")).toBeNull();
    const root = container.querySelector("[data-sh-surface='modal']");
    expect(root?.getAttribute("data-sh-plugin")).toBe("game-notes");
    expect(root?.getAttribute("data-sh-input")).toBe("pointer");
    const dialog = root?.querySelector("[role='dialog']");
    expect(dialog?.querySelector(".sh-modal__title")?.textContent).toBe("Rename");
    expect(container.querySelector("[data-rest]")).not.toBeNull();
    expect(reportFailure.mock.calls).toEqual([["dialogs.DialogFrame", "Error: no frame"]]);

    // The port holds the frame no more: the dialog stays as it was drawn.
    rerender(page());
    expect(container.querySelector("[data-sh-surface='modal'] [role='dialog']")).toBe(dialog);
    key(dialog ?? null, "Escape");
    expect([onCancel.mock.calls.length, closeModal.mock.calls.length]).toEqual([1, 1]);
    expect(reportFailure).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["at its first draw", true],
    ["at an update", false],
  ])("draws the library's confirm in a root of its own when the prompt throws %s", (_, first) => {
    silenced();
    const { broken, ui, reportFailure } = host(first);
    const [onConfirm, closeModal] = [vi.fn(), vi.fn()];
    const page = () => (
      <ShProvider pluginId="game-notes" ui={ui}>
        <ShConfirm {...base} onConfirm={onConfirm} closeModal={closeModal} />
        <p data-rest="">the rest</p>
      </ShProvider>
    );
    const { container, rerender } = render(page());
    if (!first) {
      expect(container.querySelector("[data-host='prompt']")).not.toBeNull();
      broken.now = true;
      rerender(page());
    }
    expect(container.querySelector("[data-host]")).toBeNull();
    const confirm = container.querySelector("[data-sh-surface='modal'] .sh-confirm");
    expect(confirm?.querySelector(".sh-confirm__title")?.textContent).toBe(base.title);
    expect(container.querySelector("[data-rest]")).not.toBeNull();
    expect(reportFailure.mock.calls).toEqual([["dialogs.ConfirmPrompt", "Error: no prompt"]]);

    rerender(page());
    expect(container.querySelector("[data-sh-surface='modal'] .sh-confirm")).toBe(confirm);
    click(container.querySelectorAll(".sh-confirm__actions button")[1]);
    expect([onConfirm.mock.calls.length, closeModal.mock.calls.length]).toEqual([1, 1]);
    expect(reportFailure).toHaveBeenCalledTimes(1);
  });

  it("sends an error of the modal's content on to the caller's boundary", () => {
    silenced();
    const { ui, reportFailure } = host(false);
    const Body = () => {
      throw new Error("the caller's own body");
    };
    const { container } = render(
      withProvider(
        <Caught>
          <ShModal title="Rename">
            <Body />
          </ShModal>
        </Caught>,
        ui,
      ),
    );
    expect(caughtIn(container)).toBe("the caller's own body");
    expect(reportFailure).not.toHaveBeenCalled();
  });
});
