import { act, cloneElement } from "react";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ShConfirm,
  ShModal,
  ShProvider,
  ShToggleRow,
  openShConfirm,
  openShModal,
  useSh,
  useShConfirm,
  useShModal,
} from "../src";
import type { HostUiPort, ShContextValue } from "../src";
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

// A modal stack that hands its close callback to the element it shows, as a host does.
function modalStack() {
  const shown: Array<{ element: ReactElement; open: boolean; drawn?: () => void }> = [];
  const open = (dialog: unknown) => {
    const entry = { element: dialog as ReactElement, open: true };
    shown.push(entry);
  };
  const draw = (at = shown.length - 1) => {
    const entry = shown[at];
    const view = render(
      cloneElement(entry.element, {
        closeModal: () => {
          entry.open = false;
        },
      } as Record<string, unknown>),
    );
    return view.container;
  };
  return { open, shown, draw, isOpen: (at = shown.length - 1) => shown[at]?.open };
}

const CONFIRM = {
  title: "Delete shelf?",
  confirmLabel: "Delete",
  cancelLabel: "Keep",
  onConfirm: () => undefined,
};

describe("Opening a dialog without a hook", () => {
  it("closes the dialog by the handle and by the close its drawing gets", () => {
    const stack = modalStack();
    const place = { ui: { dialogs: { open: stack.open } }, pluginId: "shelves" };
    const handle = openShModal(place, (close) => (
      <ShModal title="Rename" actions={<button type="button" onClick={close} />} />
    ));
    expect(handle).not.toBeNull();
    click(stack.draw().querySelector(".sh-modal__actions button"));
    expect(stack.isOpen()).toBe(false);

    const second = openShModal(place, <ShModal title="Tags" />);
    stack.draw();
    act(() => second?.close());
    expect(stack.isOpen()).toBe(false);
  });

  it("closes once drawn when the close comes first", () => {
    const stack = modalStack();
    const handle = openShConfirm({ ui: { dialogs: { open: stack.open } }, pluginId: "p" }, CONFIRM);
    handle?.close();
    expect(stack.isOpen()).toBe(true);
    stack.draw();
    expect(stack.isOpen()).toBe(false);
  });

  it("opens nothing and returns nothing without an opener", () => {
    expect(openShModal({ ui: {}, pluginId: "p" }, <ShModal title="x" />)).toBeNull();
    expect(openShConfirm({ ui: {}, pluginId: "p" }, CONFIRM)).toBeNull();
  });

  it("draws in a root with the place's plugin id, input mode and density", () => {
    const stack = modalStack();
    let place: ShContextValue | undefined;
    function Grab() {
      place = useSh();
      return null;
    }
    render(
      <ShProvider pluginId="shelves" input="pointer" density="compact" ui={{ dialogs: stack }}>
        <Grab />
      </ShProvider>,
    );
    openShModal(place as ShContextValue, <ShModal title="Rename" />);
    const root = stack.draw().querySelector("[data-sh-plugin='shelves']");
    expect(root?.getAttribute("data-sh-surface")).toBe("modal");
    expect(root?.getAttribute("data-sh-input")).toBe("pointer");
    expect(root?.getAttribute("data-sh-density")).toBe("compact");
    expect(root?.querySelector(".sh-modal")).not.toBeNull();
  });

  it("gives the opener's close to a modal and a confirm opened by the hooks", () => {
    const stack = modalStack();
    const opened: Array<() => void> = [];
    function Opener() {
      const modal = useShModal();
      const confirm = useShConfirm();
      opened.push(() => modal(<ShModal title="Rename" onCancel={() => undefined} />));
      opened.push(() => confirm(CONFIRM));
      return null;
    }
    render(withProvider(<Opener />, { dialogs: { open: stack.open } }));
    for (const run of opened.slice(0, 2)) run();
    key(stack.draw(0).querySelector(".sh-modal"), "Escape");
    expect(stack.isOpen(0)).toBe(false);
    click(stack.draw(1).querySelectorAll(".sh-confirm__actions button")[1]);
    expect(stack.isOpen(1)).toBe(false);
  });
});

describe("Confirm parts the host's prompt does not take", () => {
  const prompt = () => {
    const seen: Recorded[] = [];
    const ConfirmPrompt = (props: Recorded) => {
      seen.push(props);
      return <div data-prompt="" />;
    };
    return { seen, ui: { dialogs: { ConfirmPrompt } } as HostUiPort };
  };

  it("draws its own layout for content, a disabled confirm, one button and the menu button", () => {
    const parts = [
      { children: <ShToggleRow label="Also remove art" checked={false} onChange={() => {}} /> },
      { confirmDisabled: true },
      { cancelLabel: undefined },
      { confirmHint: "Delete" },
    ];
    for (const part of parts) {
      const { seen, ui } = prompt();
      const { container } = render(withProvider(<ShConfirm {...CONFIRM} {...part} />, ui));
      expect(seen).toEqual([]);
      expect(container.querySelector(".sh-confirm")).not.toBeNull();
    }
    const { container } = render(withProvider(<ShConfirm {...CONFIRM} />, prompt().ui));
    expect(container.querySelector("[data-prompt]")).not.toBeNull();
  });

  it("puts the content after the description", () => {
    const { container } = render(
      withProvider(
        <ShConfirm {...CONFIRM} description="It goes from Home.">
          <p data-extra="" />
        </ShConfirm>,
      ),
    );
    const parts = Array.from(
      container.querySelector(".sh-confirm")?.children ?? [],
      (c) => c.className.split(" ")[0],
    );
    expect(parts).toEqual([
      "sh-confirm__title",
      "sh-confirm__body",
      "sh-confirm__extra",
      "sh-confirm__actions",
    ]);
    expect(container.querySelector(".sh-confirm__extra [data-extra]")).not.toBeNull();
  });

  it("keeps a disabled confirm a stop that runs nothing until enabled", () => {
    const onConfirm = vi.fn();
    const confirm = (disabled: boolean) => (
      <ShConfirm {...CONFIRM} onConfirm={onConfirm} confirmDisabled={disabled} />
    );
    const { container, rerender } = render(withProvider(confirm(true)));
    const ok = () => container.querySelectorAll<HTMLElement>(".sh-confirm__actions button")[1];
    expect(ok().getAttribute("aria-disabled")).toBe("true");
    click(ok());
    expect(onConfirm).not.toHaveBeenCalled();
    rerender(withProvider(confirm(false)));
    click(ok());
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("has the confirm button alone without a cancel, and Escape still cancels", () => {
    const onCancel = vi.fn();
    const { container } = render(
      withProvider(<ShConfirm {...CONFIRM} cancelLabel={undefined} onCancel={onCancel} />),
    );
    expect(container.querySelectorAll(".sh-confirm__actions button")).toHaveLength(1);
    key(container.querySelector("[role='dialog']"), "Escape");
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("confirms by the menu button from anywhere, with its footer text", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onConfirm = vi.fn();
    const ui = { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } };
    const draw = (disabled: boolean) =>
      withProvider(
        <ShConfirm
          {...CONFIRM}
          onConfirm={onConfirm}
          confirmHint="Delete"
          confirmDisabled={disabled}
        />,
        ui,
      );
    const { rerender } = render(draw(true));
    const root = () => [...calls].reverse().find((c) => c.className === "sh-confirm") as Recorded;
    expect(root().onMenuActionDescription).toBe("Delete");
    const down = (code: number) => {
      let handled = false;
      act(() => {
        handled = (root().onButtonDown as (e: unknown) => boolean)(press(code).event);
      });
      return handled;
    };
    expect(down(BUTTON_CODES.START)).toBe(true);
    expect(onConfirm).not.toHaveBeenCalled();
    rerender(draw(false));
    expect(down(BUTTON_CODES.OK)).toBe(false);
    expect(down(BUTTON_CODES.START)).toBe(true);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("opens such a confirm by the hook as the library's own", () => {
    const stack = modalStack();
    let open: ((p: typeof CONFIRM & { confirmHint?: string }) => boolean) | undefined;
    function Opener() {
      open = useShConfirm();
      return null;
    }
    const { ui } = prompt();
    render(withProvider(<Opener />, { dialogs: { ...ui.dialogs, open: stack.open } }));
    open?.({ ...CONFIRM, confirmHint: "Delete" });
    open?.(CONFIRM);
    const own = stack.draw(0);
    expect(own.querySelector("[data-sh-surface='modal'] .sh-confirm")).not.toBeNull();
    expect(stack.draw(1).querySelector("[data-prompt]")).not.toBeNull();
  });

  it("runs a modal's main action once by the menu button", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onConfirm = vi.fn();
    render(
      withProvider(<ShModal title="Rename" onConfirm={onConfirm} confirmHint="Save" />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      }),
    );
    const root = calls.find((c) => c.className === "sh-modal") as Recorded;
    expect(root.onMenuActionDescription).toBe("Save");
    expect((root.onButtonDown as (e: unknown) => boolean)(press(BUTTON_CODES.START).event)).toBe(
      true,
    );
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe("Looks", () => {
  it("sets the look on the root, inherits it in a nested root and carries it to the host's stack", () => {
    const stack = modalStack();
    let place: ShContextValue | undefined;
    function Grab() {
      place = useSh();
      return null;
    }
    const { container } = render(
      <ShProvider pluginId="shelves" look="own" ui={{ dialogs: stack }}>
        <ShProvider pluginId="inner">
          <Grab />
        </ShProvider>
        <ShProvider pluginId="back" look="client" />
      </ShProvider>,
    );
    const looks = Array.from(container.querySelectorAll(".sh-root"), (r) =>
      r.getAttribute("data-sh-look"),
    );
    expect(looks).toEqual(["own", "own", "client"]);
    openShModal(place as ShContextValue, <ShModal title="Rename" />);
    expect(
      stack.draw().querySelector("[data-sh-surface='modal']")?.getAttribute("data-sh-look"),
    ).toBe("own");
    const plain = render(<ShProvider pluginId="p" />).container.firstElementChild;
    expect(plain?.hasAttribute("data-sh-look")).toBe(false);
  });
});
