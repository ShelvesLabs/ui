import { act, cloneElement, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ShButton,
  ShConfirm,
  ShDialogButtons,
  ShFolderRow,
  ShModal,
  ShProvider,
  ShRow,
  ShToggleRow,
  openShConfirm,
  openShModal,
  useSh,
  useShConfirm,
  useShDialogs,
  useShModal,
} from "../src";
import type { HostUiPort, ShContextValue } from "../src";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  otherDocument,
  press,
  render,
  stylesIn,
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

  const refusals: Array<[string, () => unknown]> = [
    ["refuses", () => ({ ok: false })],
    [
      "throws",
      () => {
        throw new Error("no stack");
      },
    ],
  ];

  it.each(refusals)("counts an opener that %s as none, and draws nothing in it", (_n, answer) => {
    const shown: ReactElement[] = [];
    const open = (dialog: unknown) => {
      shown.push(dialog as ReactElement);
      return answer();
    };
    const ui = { dialogs: { open } };
    expect(openShModal({ ui, pluginId: "p" }, <ShModal title="Rename" />)).toBeNull();
    expect(openShConfirm({ ui, pluginId: "p" }, CONFIRM)).toBeNull();
    expect(shown).toHaveLength(2);
    for (const element of shown) expect(render(element).container.innerHTML).toBe("");

    const results: boolean[] = [];
    function Asks() {
      const modal = useShModal();
      const confirm = useShConfirm();
      return (
        <button onClick={() => results.push(modal(<ShModal title="x" />), confirm(CONFIRM))} />
      );
    }
    click(render(withProvider(<Asks />, ui)).container.querySelector("button"));
    expect(results).toEqual([false, false]);
  });

  it("asks a stack that took a dialog and threw to let it go, once it draws it", () => {
    const stack = modalStack();
    const open = (dialog: unknown) => {
      stack.open(dialog);
      throw new Error("late");
    };
    const onCancel = vi.fn();
    const place = { ui: { dialogs: { open } }, pluginId: "p" };
    const content = vi.fn(() => <ShModal title="Rename" onCancel={onCancel} />);
    expect(openShModal(place, content)).toBeNull();
    expect(stack.isOpen()).toBe(true);
    expect(stack.draw().innerHTML).toBe("");
    expect(content).not.toHaveBeenCalled();
    expect(stack.isOpen()).toBe(false);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("takes back at once a dialog the host drew and then refused, leaving the one in place", () => {
    const run = vi.fn();
    const closed = vi.fn();
    const drawn: Array<() => void> = [];
    const open = (dialog: unknown) => {
      const closeModal = () => {
        closed();
        drawn[0]();
      };
      const element = cloneElement(dialog as ReactElement, { closeModal } as object);
      drawn.push(render(element).unmount);
      return { ok: false };
    };
    const props = { ...CONFIRM, onConfirm: run, onCancel: run };
    const ui = { dialogs: { open } };
    expect(openShConfirm({ ui, pluginId: "p" }, props)).toBeNull();
    render(withProvider(<ShConfirm {...props} />, ui));
    expect(closed).toHaveBeenCalledOnce();
    expect(document.querySelectorAll(".sh-confirm")).toHaveLength(1);
    expect(run).not.toHaveBeenCalled();
  });

  it("runs one callback of the host's prompt, whichever it calls first, and none after an end", () => {
    const prompts: Array<Record<string, () => void>> = [];
    const ConfirmPrompt = (props: Record<string, () => void>) => {
      prompts.push(props);
      return null;
    };
    const run = vi.fn();
    const shown: ReactElement[] = [];
    const open = (dialog: unknown) => void shown.push(dialog as ReactElement);
    const ask = () => {
      const handle = openShConfirm(
        { ui: { dialogs: { open, ConfirmPrompt } }, pluginId: "p" },
        { ...CONFIRM, onConfirm: () => run("confirm"), onCancel: () => run("cancel") },
      );
      render(cloneElement(shown[shown.length - 1], { closeModal: () => {} } as object));
      return { handle, prompt: prompts[prompts.length - 1] };
    };
    const { prompt } = ask();
    prompt.closeModal();
    prompt.onOK();
    prompt.onOK();
    prompt.onCancel();
    expect(run.mock.calls).toEqual([["confirm"]]);
    const late = ask();
    late.handle?.close();
    late.prompt.onOK();
    late.prompt.onCancel();
    expect(run).toHaveBeenCalledOnce();
  });

  it("keeps a modal whose caller takes the close, and asks its cancel each time", () => {
    const stack = modalStack();
    const onCancel = vi.fn();
    const place = { ui: { dialogs: { open: stack.open } }, pluginId: "p" };
    const handle = openShModal(
      place,
      <ShModal title="Edit" onCancel={onCancel} closeModal={() => {}} />,
    );
    const modal = stack.draw().querySelector(".sh-modal");
    key(modal, "Escape");
    key(modal, "Escape");
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(stack.isOpen()).toBe(true);
    act(() => handle?.close());
    key(modal, "Escape");
    expect(stack.isOpen()).toBe(false);
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it("closes through the opener's answer when the dialog is given no close", () => {
    const close = vi.fn();
    const shown: ReactElement[] = [];
    const open = (dialog: unknown) => {
      shown.push(dialog as ReactElement);
      return { ok: true, close };
    };
    const onCancel = vi.fn();
    openShModal(
      { ui: { dialogs: { open } }, pluginId: "p" },
      <ShModal title="x" onCancel={onCancel} />,
    );
    key(render(shown[0]).container.querySelector(".sh-modal"), "Escape");
    expect(onCancel).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
  });

  it("ends a dialog once, whatever asks for it after", () => {
    const stack = modalStack();
    const place = { ui: { dialogs: { open: stack.open } }, pluginId: "p" };
    const run = vi.fn();
    const closed = vi.fn();
    const drawWith = () =>
      render(
        cloneElement(stack.shown[stack.shown.length - 1].element, {
          closeModal: closed,
        } as Record<string, unknown>),
      ).container;
    openShConfirm(place, {
      ...CONFIRM,
      onConfirm: () => run("confirm"),
      onCancel: () => run("cancel"),
    });
    const confirm = drawWith();
    const buttons = confirm.querySelectorAll(".sh-confirm__actions .sh-btn");
    click(buttons[1]);
    click(buttons[1]);
    key(confirm.querySelector(".sh-confirm"), "Escape");
    expect(run.mock.calls).toEqual([["confirm"]]);
    expect(closed).toHaveBeenCalledOnce();

    const handle = openShModal(place, <ShModal title="x" onCancel={() => run("late")} />);
    const modal = drawWith();
    act(() => handle?.close());
    key(modal.querySelector(".sh-modal"), "Escape");
    expect(run).toHaveBeenCalledOnce();
    expect(closed).toHaveBeenCalledTimes(2);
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

  it("marks the root the stack holds, not one inside the host's frame", () => {
    const stack = modalStack();
    const DialogFrame = (props: { children?: ReactNode }) => (
      <div data-frame="">{props.children}</div>
    );
    const bare = { ui: { dialogs: { open: stack.open } }, pluginId: "shelves" };
    const framed = { ui: { dialogs: { open: stack.open, DialogFrame } }, pluginId: "shelves" };
    openShModal(bare, <ShModal title="Add to the tabs?" />);
    openShConfirm(bare, CONFIRM);
    openShModal(bare, <ShModal title="Edit shelf" size="full" />);
    openShModal(framed, <ShModal title="Rename" />);
    const stacked = (at: number) =>
      stack.draw(at).querySelector("[data-sh-surface='modal']")?.getAttribute("data-sh-stack");
    expect([0, 1, 2, 3].map(stacked)).toEqual(["true", "true", "true", null]);
    expect(stack.draw(2).querySelector("[data-sh-stack] > .sh-modal-band")).not.toBeNull();
    expect(stack.draw(3).querySelector("[data-frame] > .sh-root > .sh-modal")).not.toBeNull();
    const page = render(<ShProvider pluginId="p" surface="page" />).container.firstElementChild;
    expect(page?.hasAttribute("data-sh-stack")).toBe(false);
  });

  it("holds the place's stylesheet where the dialog is drawn until it closes", () => {
    const main = otherDocument();
    const shown: ReactElement[] = [];
    const open = (dialog: unknown) => void shown.push(dialog as ReactElement);
    openShModal(
      { ui: { dialogs: { open } }, pluginId: "shelves", css: ".x{}" },
      <ShModal title="Rename" />,
    );
    main.show(shown[0]);
    expect(main.container.querySelector("[data-sh-plugin='shelves'] .sh-modal")).not.toBeNull();
    expect(stylesIn(main.doc)).toEqual([".x{}"]);
    main.close();
    expect(stylesIn(main.doc)).toEqual([]);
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

describe("Focus after a dialog drawn in place", () => {
  const dialogOf = (confirm: boolean | undefined, close: () => void) =>
    confirm ? (
      <ShConfirm {...CONFIRM} onConfirm={close} onCancel={close} />
    ) : (
      <ShModal
        title="Rename"
        onCancel={close}
        actions={<ShButton onActivate={close}>Done</ShButton>}
      >
        <ShRow label="Name" focusable autoFocus />
      </ShModal>
    );

  // A button that draws a dialog in place, the dialog's first stop taking the focus; with `swap`
  // the dialog takes the button's place.
  function Opener(p: { confirm?: boolean; swap?: boolean; onClose?: () => void }) {
    const [open, setOpen] = useState(false);
    const close = () => {
      p.onClose?.();
      setOpen(false);
    };
    const swapped = open && p.swap;
    return (
      <>
        {swapped ? null : <button data-opener="" onClick={() => setOpen(true)} />}
        {open ? dialogOf(p.confirm, close) : null}
      </>
    );
  }

  const openFrom = (container: HTMLElement) => {
    const opener = container.querySelector<HTMLElement>("[data-opener]");
    opener?.focus();
    click(opener);
    const first = container.querySelector<HTMLElement>(".sh-row, .sh-confirm .sh-btn");
    first?.focus();
    return { opener, first };
  };

  it("gives focus back to the opening button when a modal or a confirm goes", () => {
    const modal = render(withProvider(<Opener />));
    let { opener } = openFrom(modal.container);
    key(modal.container.querySelector(".sh-modal"), "Escape");
    expect(document.activeElement).toBe(opener);
    openFrom(modal.container);
    click(modal.container.querySelector(".sh-modal__actions .sh-btn"));
    expect(document.activeElement).toBe(opener);

    const confirm = render(withProvider(<Opener confirm />));
    ({ opener } = openFrom(confirm.container));
    click(confirm.container.querySelectorAll(".sh-confirm__actions .sh-btn")[0]);
    expect(document.activeElement).toBe(opener);
  });

  function Editor() {
    const [asking, ask] = useState(false);
    const keep = () => ask(false);
    const sure = <ShConfirm {...CONFIRM} destructive cancelFirst onCancel={keep} />;
    return (
      <>
        <ShModal title="Edit shelf" onCancel={() => ask(true)} size="expanded">
          <ShRow label="Name" onActivate={() => undefined} />
        </ShModal>
        {asking ? sure : null}
      </>
    );
  }

  it.each([
    ["B", (cancel: Element) => key(cancel, "Escape")],
    ["A", (cancel: Element) => click(cancel)],
  ])("starts a confirm over a modal on its cancel, %s giving focus back", (_name, leave) => {
    const { container } = render(withProvider(<Editor />));
    const row = container.querySelector<HTMLElement>(".sh-row");
    act(() => row?.focus());
    key(row, "Escape");
    const cancel = document.activeElement as HTMLElement;
    expect(cancel.textContent).toBe("Keep");
    leave(cancel);
    expect(container.querySelector(".sh-confirm")).toBeNull();
    expect(document.activeElement).toBe(row);
  });

  it("draws its own confirm for one that starts on cancel, and not the host's prompt", () => {
    const ConfirmPrompt = () => <div data-prompt="" />;
    const ui = { dialogs: { ConfirmPrompt } };
    const own = render(withProvider(<ShConfirm {...CONFIRM} cancelFirst />, ui)).container;
    expect(own.querySelector("[data-prompt]")).toBeNull();
    const lent = render(withProvider(<ShConfirm {...CONFIRM} destructive />, ui)).container;
    expect(lent.querySelector("[data-prompt]")).not.toBeNull();
  });

  it("gives focus back through the host's focus request", () => {
    const moveTo = vi.fn((el: Element) => {
      (el as HTMLElement).focus();
      return true;
    });
    const { container } = render(withProvider(<Opener />, { focus: { moveTo } }));
    const { opener } = openFrom(container);
    key(container.querySelector(".sh-modal"), "Escape");
    expect(moveTo).toHaveBeenLastCalledWith(opener);
    expect(document.activeElement).toBe(opener);
  });

  it("leaves focus where the caller puts it, and moves none without the opening button", () => {
    const elsewhere = document.createElement("button");
    document.body.appendChild(elsewhere);
    const kept = render(withProvider(<Opener onClose={() => elsewhere.focus()} />));
    openFrom(kept.container);
    key(kept.container.querySelector(".sh-modal"), "Escape");
    expect(document.activeElement).toBe(elsewhere);
    elsewhere.remove();

    const swapped = render(withProvider(<Opener swap />));
    openFrom(swapped.container);
    key(swapped.container.querySelector(".sh-modal"), "Escape");
    expect(document.activeElement).toBe(document.body);
  });

  it("moves no focus for a dialog on the host's modal stack", () => {
    const opener = document.createElement("button");
    document.body.appendChild(opener);
    opener.focus();
    const shown: ReactElement[] = [];
    const open = (dialog: unknown) => void shown.push(dialog as ReactElement);
    openShModal(
      { ui: { dialogs: { open } }, pluginId: "shelves" },
      <ShModal title="Rename">
        <ShRow label="Name" focusable autoFocus />
      </ShModal>,
    );
    const view = render(
      cloneElement(shown[0], { closeModal: () => undefined } as Record<string, unknown>),
    );
    expect(document.activeElement?.closest(".sh-modal")).not.toBeNull();
    view.unmount();
    expect(document.activeElement).not.toBe(opener);
    opener.remove();
  });
});

describe("One dialog over the page", () => {
  function Page(p: { onCover: () => void; onUncover: () => void }) {
    const dialogs = useShDialogs({ onCover: p.onCover, onUncover: p.onUncover });
    const rename = () =>
      dialogs.open((close) => (
        <ShModal title="Rename" actions={<button type="button" onClick={close} />} />
      ));
    return dialogs.held ?? <ShButton onActivate={rename}>Rename</ShButton>;
  }

  const page = (ui: HostUiPort, onCover = vi.fn(), onUncover = vi.fn()) => (
    <ShProvider pluginId="shelves" ui={ui}>
      <Page onCover={onCover} onUncover={onUncover} />
    </ShProvider>
  );

  it("holds the dialog in place of the page without a modal stack, and gives the page back", () => {
    const onCover = vi.fn();
    const onUncover = vi.fn();
    const { container } = render(page({}, onCover, onUncover));
    click(container.querySelector(".sh-btn"));
    expect(container.querySelector(".sh-modal")).not.toBeNull();
    expect(container.querySelector(".sh-btn")).toBeNull();
    expect(onCover).toHaveBeenCalledOnce();
    click(container.querySelector(".sh-modal__actions button"));
    expect(container.querySelector(".sh-modal")).toBeNull();
    expect(container.querySelector(".sh-btn")).not.toBeNull();
    expect(onUncover).toHaveBeenCalledOnce();
  });

  it("opens on the host's stack where there is one, and holds nothing", () => {
    const stack = modalStack();
    const onCover = vi.fn();
    const { container } = render(page({ dialogs: { open: stack.open } }, onCover));
    click(container.querySelector(".sh-btn"));
    expect(stack.shown).toHaveLength(1);
    expect(container.querySelector(".sh-modal")).toBeNull();
    expect(onCover).not.toHaveBeenCalled();
  });
});

describe("Dialog parts", () => {
  it("ends a dialog with cancel and the main action, neither of which does anything while busy", () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const parts = (busy?: string) =>
      withProvider(
        <ShDialogButtons
          cancelLabel="Keep"
          confirmLabel="Delete"
          destructive
          busy={busy}
          onCancel={onCancel}
          onConfirm={onConfirm}
        />,
      );
    const { container, rerender } = render(parts());
    const [cancel, confirm] = Array.from(container.querySelectorAll(".sh-btn"));
    expect(confirm.getAttribute("data-sh-variant")).toBe("danger");
    click(cancel);
    click(confirm);
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).toHaveBeenCalledOnce();
    rerender(parts("Deleting"));
    const [held, busy] = Array.from(container.querySelectorAll(".sh-btn"));
    click(held);
    click(busy);
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(held.getAttribute("aria-disabled")).toBe("true");
    expect(container.textContent).toContain("Deleting");
  });

  it("keeps the main button from acting while it is turned off, and cancel working", () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const { container } = render(
      withProvider(
        <ShDialogButtons
          cancelLabel="Back"
          confirmLabel="Import"
          confirmDisabled
          onCancel={onCancel}
          onConfirm={onConfirm}
        />,
      ),
    );
    const [cancel, confirm] = Array.from(container.querySelectorAll(".sh-btn"));
    click(confirm);
    click(cancel);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledOnce();
    expect(confirm.getAttribute("aria-disabled")).toBe("true");
    expect(cancel.getAttribute("aria-disabled")).toBeNull();
  });

  it("puts a folder's path beside the button that changes it", () => {
    const { container } = render(
      withProvider(
        <ShFolderRow path="/home/deck/Backups">
          <ShButton onActivate={() => undefined}>Browse</ShButton>
        </ShFolderRow>,
      ),
    );
    const row = container.querySelector(".sh-folder-row");
    expect(row?.firstElementChild?.textContent).toBe("/home/deck/Backups");
    expect(row?.lastElementChild?.textContent).toBe("Browse");
  });
});
