import { describe, expect, it, vi } from "vitest";
import { ShButton, ShConfirm, ShModal, ShProvider, useShConfirm, useShModal } from "../src";
import { click, key, recordListeners, render, withProvider } from "./helpers";

const base = { title: "Install Clock Overlay?", confirmLabel: "Install", cancelLabel: "Cancel" };

describe("Dialogs", () => {
  it("draws its own dialog when the host has no confirm prompt", () => {
    const onConfirm = vi.fn();
    const { container } = render(
      <ShProvider pluginId="shelveshub">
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
      <ShProvider pluginId="shelveshub" ui={{ dialogs: { ConfirmPrompt } }}>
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
          wide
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
      <ShProvider pluginId="shelveshub" ui={{ dialogs: { ConfirmPrompt } }}>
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
