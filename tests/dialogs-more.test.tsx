import { act, useState } from "react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ShButton, ShComboDialog, ShConfirm, ShModal, ShPillTabs, ShToggleRow } from "../src";
import type { ShComboKey } from "../src";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  press,
  readCss,
  recordListeners,
  render,
  withProvider,
} from "./helpers";
import type { Recorded } from "./helpers";

const noop = () => undefined;
const TABS = [
  { id: "look", label: "Look" },
  { id: "place", label: "Place" },
  { id: "rules", label: "Rules" },
];

// The own look's token block.
const ownLook = () => {
  const tokens = readCss("tokens.css");
  return tokens.slice(tokens.indexOf(':where([data-sh-look="own"])')).split("}")[0];
};

function keyUp(el: Element | null, keyName: string) {
  act(() => {
    el?.dispatchEvent(new KeyboardEvent("keyup", { key: keyName, bubbles: true }));
  });
}

describe("Modal", () => {
  it("carries its size", () => {
    const { container } = render(
      withProvider(
        <>
          <ShModal title="A" />
          <ShModal title="B" size="narrow" />
          <ShModal title="C" size="wide" />
          <ShModal title="D" size="full" />
          <ShModal title="E" size="expanded" />
        </>,
      ),
    );
    expect(
      Array.from(container.querySelectorAll(".sh-modal"), (m) => m.getAttribute("data-sh-size")),
    ).toEqual([null, "narrow", "wide", "full", "expanded"]);
    const base = readCss("base.css");
    expect(base).toMatch(/\.sh-modal \{[^}]*width: var\(--sh-modal-regular\); max-width: 100%;/);
    for (const size of ["narrow", "wide"]) {
      expect(base).toMatch(
        new RegExp(
          `\\.sh-modal\\[data-sh-size="${size}"\\] \\{ width: var\\(--sh-modal-${size}\\); \\}`,
        ),
      );
    }
  });

  it("takes a share of its place when expanded, clear of the bars, in every place", () => {
    const base = readCss("base.css");
    const expanded = /\.sh-modal\[data-sh-size="expanded"\] \{([^}]*)\}/.exec(base)?.[1] ?? "";
    expect(expanded).toMatch(
      /width: min\(var\(--sh-modal-expanded-w\), var\(--sh-modal-expanded-ratio\) \* var\(--sh-modal-expanded-h\), var\(--sh-modal-expanded-max\)\);/,
    );
    expect(expanded).toMatch(
      /height: min\(var\(--sh-modal-expanded-h\), 100cqh - var\(--sh-modal-bars, calc\(var\(--sh-bar-top\) \+ var\(--sh-bar-bottom\)\)\) - 2 \* var\(--sh-modal-expanded-end\)\);/,
    );
    expect(base).toMatch(/\{[^@]*\.sh-modal \{ --sh-modal-bars: 0px; \}/);
    const tokens = readCss("tokens.css");
    for (const [name, size] of [
      ["w", "87.5cqw"],
      ["h", "84cqh"],
      ["ratio", "1.9"],
      ["max", "80em"],
      ["end", "0.625em"],
      ["pad", "1em"],
    ])
      expect(tokens).toContain(`--sh-modal-expanded-${name}: ${size};`);
  });

  it("names the host's frame only around an expanded modal, which it lets be as wide", () => {
    const frames: Array<Record<string, unknown>> = [];
    const DialogFrame = (props: { children?: ReactNode; className?: string }) => {
      frames.push(props);
      return <div className={props.className}>{props.children}</div>;
    };
    const ui = { dialogs: { DialogFrame } };
    const { container } = render(withProvider(<ShModal title="Edit" size="expanded" />, ui));
    expect(container.querySelector(".sh-modal-frame > .sh-root > .sh-modal")).not.toBeNull();
    render(withProvider(<ShModal title="Edit" size="wide" />, ui));
    expect(frames.map((f) => "className" in f)).toEqual([true, false]);
    const base = readCss("base.css");
    expect(base).toMatch(
      /\.sh-modal-frame:has\(\[data-sh-plugin\] > \.sh-modal\) \{ width: fit-content; padding: 0; border: 0;/,
    );
  });

  it("measures its height, and its width when full, by its place and never by the window", () => {
    const base = readCss("base.css");
    expect(base).toMatch(
      /\.sh-modal \{[^}]*max-height: calc\(100cqh - var\(--sh-place-top, 0px\) - var\(--sh-place-bottom, 0px\) - 2 \* var\(--sh-gap-lg\)\);/,
    );
    expect(base).toMatch(
      /\.sh-modal\[data-sh-size="full"\] \{\s*width: var\(--sh-modal-full-w, [^;]*; height: var\(--sh-modal-full-h, auto\);/,
    );
    const own = ownLook();
    expect(own).toMatch(/--sh-modal-full-w: calc\(100cqw - 2 \* var\(--sh-gap-lg\)\);/);
    expect(own).toMatch(
      /--sh-modal-full-h: calc\(100cqh - var\(--sh-place-top, 0px\) - var\(--sh-place-bottom, 0px\) - 2 \* var\(--sh-gap-lg\)\);/,
    );
    const modalRules = base.match(/[^{}]*\.sh-modal[^{}]*\{[^}]*\}/g) ?? [];
    expect([...modalRules, own].join("\n")).not.toMatch(/\d(vh|vw|dvh|svh|lvh)\b/);
  });

  it("centers a dialog the stack holds between the client's bars, not a full one nor one in a host's box", () => {
    const base = readCss("base.css").replace(/\/\*[\s\S]*?\*\//g, "");
    const root = ':where([data-sh-plugin][data-sh-stack="true"])';
    const stacked = `${root}:not(:has(> .sh-modal-band))`;
    const rules = base.split(stacked).slice(1);
    expect(rules).toHaveLength(2);
    expect(rules[0]).toMatch(
      /^ \{\s*box-sizing: border-box; min-height: 100cqh; padding-block: var\(--sh-place-top\) var\(--sh-place-bottom\); align-content: center;\s*\}/,
    );
    expect(base).toMatch(/@container \(height >= 0px\) \{\s*$/m);
    expect(rules[1]).toMatch(/^ \{ min-height: 0; \}/);
    const places = base.split(`${root} {`).slice(1);
    expect(places.map((rule) => rule.slice(0, rule.indexOf("}")).trim())).toEqual([
      "--sh-place-top: var(--sh-bar-top); --sh-place-bottom: var(--sh-bar-bottom);",
      "--sh-place-top: 0px; --sh-place-bottom: 0px;",
    ]);
    // The root stays a block: no other rule lays out a root on the modal surface.
    expect(base).not.toMatch(/data-sh-surface="modal"/);
    expect(base).toMatch(/\.sh-modal \{[^}]*margin: 0 auto;/);
  });

  it("draws a full modal alone in a band and the other sizes without one", () => {
    const { container } = render(
      withProvider(
        <>
          <ShModal title="Edit shelf" size="full" />
          <ShModal title="Rename" size="wide" />
          <ShModal title="Remove" />
        </>,
      ),
    );
    const bands = container.querySelectorAll(".sh-modal-band");
    expect(bands).toHaveLength(1);
    expect(Array.from(bands[0].children, (c) => c.getAttribute("data-sh-size"))).toEqual(["full"]);
    const unbanded = container.querySelectorAll(":not(.sh-modal-band) > .sh-modal");
    expect(Array.from(unbanded, (m) => m.querySelector("h2")?.textContent)).toEqual([
      "Rename",
      "Remove",
    ]);
  });

  it("scrolls the full modal whole by the client's measures in the client's look", () => {
    const base = readCss("base.css");
    expect(readCss("tokens.css")).toMatch(/--sh-modal-client: 660px;/);
    expect(base).toMatch(
      /\.sh-modal\[data-sh-size="full"\] \{\s*width: var\(--sh-modal-full-w, var\(--sh-modal-client\)\); height: var\(--sh-modal-full-h, auto\); max-height: var\(--sh-modal-full-h, none\);/,
    );
    expect(base).toMatch(
      /\.sh-modal-band \{\s*display: var\(--sh-modal-band-display, block\); max-height: calc\(100cqh - var\(--sh-place-top, 0px\) - var\(--sh-place-bottom, 0px\)\);\s*margin-block-start: var\(--sh-place-top, 0px\); padding: 24px; overflow-y: auto; scroll-padding-block-end: 78px;/,
    );
    expect(base).toMatch(
      /\.sh-modal\[data-sh-size="full"\] \.sh-modal__actions \{ gap: var\(--sh-modal-actions-gap, 28px\); \}/,
    );
  });

  it("keeps the full modal's title at the band's top while the rest scrolls, not in the own look", () => {
    expect(readCss("base.css")).toMatch(
      /\.sh-modal-band > \.sh-modal > \.sh-modal__title \{\s*position: var\(--sh-modal-title-position, sticky\); top: -24px;/,
    );
    expect(readCss("base.css")).toMatch(
      /\.sh-modal-band \{[^}]*scroll-padding-block-start: calc\(var\(--sh-lh-xl\) \+ 24px\);/,
    );
    expect(ownLook()).toMatch(/--sh-modal-title-position: static;/);
  });

  it("keeps the content 26 px inside a full card in the client's look, 24 in the own", () => {
    expect(readCss("base.css")).toMatch(
      /\.sh-modal\[data-sh-size="full"\] \{[^}]*padding: var\(--sh-modal-full-pad, 26px\);/,
    );
    expect(readCss("base.css")).toMatch(/\.sh-modal \{[^}]*padding: 24px;/);
    expect(ownLook()).toMatch(/--sh-modal-full-pad: 24px;/);
  });

  it("gives the buttons of a modal and a confirm equal shares of their row", () => {
    const base = readCss("base.css");
    for (const actions of ["sh-modal__actions", "sh-confirm__actions"]) {
      expect(base).toMatch(
        new RegExp(`\\.${actions} \\{[^}]*grid-auto-columns: minmax\\(0, 1fr\\);`),
      );
    }
  });

  it("draws no band box in the own look, where the body scrolls", () => {
    const own = ownLook();
    expect(own).toMatch(/--sh-modal-band-display: contents;/);
    expect(own).toMatch(/--sh-modal-actions-gap: var\(--sh-gap-md\);/);
    expect(readCss("base.css")).toMatch(
      /\.sh-modal__body \{[^}]*flex: 1 1 auto; min-height: 0; overflow-y: auto;/,
    );
  });

  it("keeps a long body's rows at their height and lets a part's own flex win", () => {
    const sheet = document.createElement("style");
    sheet.textContent = `.filled { flex: 1 1 auto; }\n${readCss("base.css")}`;
    document.head.appendChild(sheet);
    const { container } = render(
      withProvider(
        <ShModal title="Import">
          <ShToggleRow label="Couch" description="Visible" checked onChange={noop} />
          <div className="filled">log</div>
        </ShModal>,
      ),
    );
    const [row, filled] = Array.from(
      container.querySelectorAll(".sh-modal__body > *"),
      (part) => getComputedStyle(part).flexShrink,
    );
    sheet.remove();
    expect(row).toBe("0");
    expect(filled).toBe("1");
  });

  it("keeps the band inside the plugin root a host's frame holds", () => {
    const DialogFrame = (props: { children?: ReactNode }) => (
      <div data-frame="">{props.children}</div>
    );
    const { container } = render(
      withProvider(<ShModal title="Edit shelf" size="full" />, { dialogs: { DialogFrame } }),
    );
    expect(
      container.querySelector("[data-frame] > .sh-root > .sh-modal-band > .sh-modal"),
    ).not.toBeNull();
  });

  it("puts a control at the end of the title's line, and none leaves the line as it was", () => {
    const sizes = [undefined, "narrow", "full", "expanded"] as const;
    for (const size of sizes) {
      const { container } = render(
        withProvider(
          <ShModal
            title="Edit shelf"
            size={size}
            titleControl={<ShToggleRow label="On Home" checked onChange={noop} />}
            strip={<ShButton onActivate={noop}>Name</ShButton>}
          />,
        ),
      );
      const modal = container.querySelector(".sh-modal") as HTMLElement;
      const head = modal.querySelector(":scope > .sh-modal__head > .sh-modal__title");
      expect(modal.getAttribute("aria-labelledby")).toBe(head?.id);
      const stops = Array.from(modal.querySelectorAll("[tabindex='0'], button"));
      expect(stops.map((s) => s.textContent)).toEqual(["On Home", "Name"]);
    }
    const plain = render(withProvider(<ShModal title="Edit shelf" />)).container;
    expect(plain.querySelector(".sh-modal")?.firstElementChild?.className).toBe("sh-modal__title");
  });

  it("holds the body and what stands beside it as two groups of one line", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(
        <ShModal title="New shelf" size="expanded" aside={<p>preview</p>}>
          <ShButton onActivate={noop}>Filter</ShButton>
        </ShModal>,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const columns = container.querySelector(".sh-modal > .sh-modal__columns") as HTMLElement;
    expect(Array.from(columns.children, (c) => c.className)).toEqual([
      "sh-modal__body",
      "sh-modal__aside",
    ]);
    const flowOf = (name: string) => calls.find((c) => c.className === name)?.["flow-children"];
    expect(flowOf("sh-modal__columns")).toBe("row");
    expect(flowOf("sh-modal__body")).toBe("column");
    expect(readCss("base.css")).toMatch(
      /@container sh-expanded \(width >= 37\.75em\) \{\s*[^{]*\.sh-modal__columns \{ flex-direction: row;/,
    );
  });

  it("puts the strip after the title and the tabs before the body", () => {
    const { container } = render(
      withProvider(
        <ShModal
          title="Edit shelf"
          strip={<div>preview</div>}
          tabs={<ShPillTabs ariaLabel="Parts" tabs={TABS} active="look" onChange={noop} />}
        >
          <p>fields</p>
        </ShModal>,
      ),
    );
    const modal = container.querySelector(".sh-modal") as HTMLElement;
    expect(Array.from(modal.children, (c) => c.className)).toEqual([
      "sh-modal__title",
      "sh-modal__strip",
      "sh-modal__tabs",
      "sh-modal__body",
    ]);
  });

  it("switches its tabs with the bumpers while focus is in it, consuming the press", () => {
    const { MockFocusable, calls } = createMockFocusable();
    function Editor() {
      const [tab, setTab] = useState("look");
      return (
        <ShModal
          title="Edit shelf"
          tabs={<ShPillTabs ariaLabel="Parts" tabs={TABS} active={tab} onChange={setTab} />}
        />
      );
    }
    const { container } = render(
      withProvider(<Editor />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      }),
    );
    const bumper = (code: number) => {
      const down = [...calls].reverse().find((c) => c.className === "sh-modal")?.onButtonDown as (
        e: unknown,
      ) => boolean;
      const p = press(code);
      let handled = false;
      act(() => {
        handled = down(p.event);
      });
      return { handled, stop: p.stop };
    };
    const active = () => container.querySelector("[role='tab'][aria-selected='true']")?.textContent;
    expect(bumper(BUTTON_CODES.BUMPER_RIGHT).handled).toBe(true);
    bumper(BUTTON_CODES.BUMPER_RIGHT);
    expect(active()).toBe("Rules");
    const wrap = bumper(BUTTON_CODES.BUMPER_RIGHT);
    expect(wrap.stop).toHaveBeenCalledTimes(1);
    expect(active()).toBe("Look");
    bumper(BUTTON_CODES.BUMPER_LEFT);
    expect(active()).toBe("Rules");
  });

  it("leaves the bumpers alone in a modal without tabs", () => {
    const { MockFocusable, calls } = createMockFocusable();
    render(
      withProvider(<ShModal title="Plain" />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      }),
    );
    const down = calls.find((c: Recorded) => c.className === "sh-modal")?.onButtonDown as (
      e: unknown,
    ) => boolean;
    expect(down(press(BUTTON_CODES.BUMPER_RIGHT).event)).toBe(false);
  });
});

describe("Busy confirm", () => {
  it("shows busy in its confirm button and runs nothing until cleared", () => {
    const calls: string[] = [];
    const confirm = (busy?: string) => (
      <ShConfirm
        title="Uninstall?"
        confirmLabel="Uninstall"
        cancelLabel="Keep"
        busy={busy}
        onConfirm={() => calls.push("confirm")}
        onCancel={() => calls.push("cancel")}
        closeModal={() => calls.push("close")}
      />
    );
    const { container, rerender } = render(withProvider(confirm("Removing")));
    const [cancel, ok] = Array.from(
      container.querySelectorAll<HTMLElement>(".sh-confirm__actions button"),
    );
    expect(ok.textContent).toBe("Removing");
    expect(ok.querySelector(".sh-spinner")).not.toBeNull();
    expect(cancel.getAttribute("aria-disabled")).toBe("true");
    click(ok);
    click(cancel);
    key(container.querySelector("[role='dialog']"), "Escape");
    expect(calls).toEqual([]);
    rerender(withProvider(confirm()));
    click(container.querySelectorAll<HTMLElement>(".sh-confirm__actions button")[1]);
    expect(calls).toEqual(["confirm", "close"]);
  });
});

describe("Combo dialog", () => {
  const host = () => {
    const { MockFocusable, calls } = createMockFocusable();
    const last = () =>
      [...calls].reverse().find((c) => c.className === "sh-combo__keys") as Recorded;
    return {
      ui: { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      down: (code: number) => {
        let handled = false;
        act(() => {
          handled = (last().onButtonDown as (e: unknown) => boolean)(press(code).event);
        });
        return handled;
      },
      up: (code: number) =>
        act(() => (last().onButtonUp as (e: unknown) => void)(press(code).event)),
    };
  };
  const dialog = (onDone: (c: ShComboKey[]) => void, onCancel = noop, maxKeys?: number) => (
    <ShComboDialog
      title="Screenshot"
      hint="Hold the buttons, then let go"
      cancelLabel="Cancel"
      maxKeys={maxKeys}
      onDone={onDone}
      onCancel={onCancel}
    />
  );

  it("reports the held buttons in the order pressed once all are released", () => {
    const onDone = vi.fn();
    const { ui, down, up } = host();
    const { container } = render(withProvider(dialog(onDone), ui));
    expect(container.querySelector(".sh-modal__title")?.textContent).toBe("Screenshot");
    expect(container.querySelector(".sh-modal__desc")?.textContent).toBe(
      "Hold the buttons, then let go",
    );
    expect(down(BUTTON_CODES.SECONDARY)).toBe(true);
    expect(down(BUTTON_CODES.BUMPER_LEFT)).toBe(true);
    expect(container.querySelectorAll(".sh-combo__keys .sh-mark")).toHaveLength(2);
    up(BUTTON_CODES.SECONDARY);
    expect(onDone).not.toHaveBeenCalled();
    up(BUTTON_CODES.BUMPER_LEFT);
    expect(onDone).toHaveBeenCalledExactlyOnceWith([
      { button: "SECONDARY" },
      { button: "BUMPER_LEFT" },
    ]);
  });

  it("leaves out a button past the maximum", () => {
    const onDone = vi.fn();
    const { ui, down, up } = host();
    render(withProvider(dialog(onDone, noop, 2), ui));
    for (const code of [BUTTON_CODES.OK, BUTTON_CODES.SECONDARY, BUTTON_CODES.OPTIONS]) down(code);
    for (const code of [BUTTON_CODES.OK, BUTTON_CODES.SECONDARY, BUTTON_CODES.OPTIONS]) up(code);
    expect(onDone).toHaveBeenCalledExactlyOnceWith([{ button: "OK" }, { button: "SECONDARY" }]);
  });

  it("cancels on B alone, and takes B held with another button as a combination", () => {
    const onDone = vi.fn();
    const onCancel = vi.fn();
    const alone = host();
    render(withProvider(dialog(onDone, onCancel), alone.ui));
    alone.down(BUTTON_CODES.CANCEL);
    alone.up(BUTTON_CODES.CANCEL);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
    const held = host();
    render(withProvider(dialog(onDone, onCancel), held.ui));
    held.down(BUTTON_CODES.CANCEL);
    held.down(BUTTON_CODES.OK);
    held.up(BUTTON_CODES.OK);
    held.up(BUTTON_CODES.CANCEL);
    expect(onDone).toHaveBeenCalledExactlyOnceWith([{ button: "CANCEL" }, { button: "OK" }]);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("reads no press after it reports or unmounts", () => {
    const onDone = vi.fn();
    const { ui, down, up } = host();
    const { unmount } = render(withProvider(dialog(onDone), ui));
    down(BUTTON_CODES.OK);
    up(BUTTON_CODES.OK);
    expect(down(BUTTON_CODES.SECONDARY)).toBe(false);
    up(BUTTON_CODES.SECONDARY);
    expect(onDone).toHaveBeenCalledTimes(1);
    unmount();
    const other = host();
    const second = render(withProvider(dialog(onDone), other.ui));
    other.down(BUTTON_CODES.OK);
    second.unmount();
    expect(other.down(BUTTON_CODES.SECONDARY)).toBe(false);
    other.up(BUTTON_CODES.OK);
    other.up(BUTTON_CODES.SECONDARY);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("reads keys on its own element in the fallback, Escape alone cancelling", () => {
    const onDone = vi.fn();
    const onCancel = vi.fn();
    const listeners = recordListeners();
    const { container } = render(withProvider(dialog(onDone, onCancel)));
    const keys = container.querySelector(".sh-combo__keys") as HTMLElement;
    expect(document.activeElement).toBe(keys);
    expect(key(keys, "Control").defaultPrevented).toBe(true);
    key(keys, "k");
    expect(Array.from(keys.querySelectorAll(".sh-key"), (k) => k.textContent)).toEqual([
      "Control",
      "K",
    ]);
    keyUp(keys, "k");
    keyUp(keys, "Control");
    expect(onDone).toHaveBeenCalledExactlyOnceWith([{ key: "Control" }, { key: "K" }]);
    key(keys, "Tab");
    keyUp(keys, "Tab");
    expect(onDone).toHaveBeenCalledTimes(1);
    const second = render(withProvider(dialog(onDone, onCancel))).container;
    const own = second.querySelector(".sh-combo__keys") as HTMLElement;
    key(own, "Escape");
    keyUp(own, "Escape");
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(listeners.added).toEqual([]);
    listeners.restore();
  });

  it("cancels from its button, at its least size in both densities", () => {
    const onCancel = vi.fn();
    const { container } = render(withProvider(dialog(noop, onCancel)));
    click(container.querySelector(".sh-modal__actions button"));
    expect(onCancel).toHaveBeenCalledTimes(1);
    const tokens = readCss("tokens.css");
    expect(tokens).toMatch(/--sh-combo-w: 440px;[\s\S]*--sh-combo-w: 330px;/);
    expect(tokens).toMatch(/--sh-combo-h: 248px;[\s\S]*--sh-combo-h: 186px;/);
    expect(readCss("base.css")).toMatch(
      /\.sh-combo \{ width: min\(var\(--sh-combo-w\), 100%\); min-height: var\(--sh-combo-h\); \}/,
    );
  });
});

describe("Combo dialog fed by the caller", () => {
  const host = () => {
    const { MockFocusable, calls } = createMockFocusable();
    const last = () =>
      [...calls].reverse().find((c) => c.className === "sh-combo__keys") as Recorded;
    const send = (handler: string, code: number) => {
      let handled = false;
      act(() => {
        handled = (last()[handler] as (e: unknown) => boolean)(press(code).event) ?? false;
      });
      return handled;
    };
    return {
      ui: { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      down: (code: number) => send("onButtonDown", code),
      up: (code: number) => send("onButtonUp", code),
    };
  };
  function Fed(p: {
    parts: ShComboKey[];
    complete?: boolean;
    onDone: (c: ShComboKey[]) => void;
    onCancel?: () => void;
    closeModal?: () => void;
  }) {
    return (
      <ShComboDialog
        title="Screenshot"
        cancelLabel="Cancel"
        parts={p.parts}
        complete={p.complete}
        onDone={p.onDone}
        onCancel={p.onCancel ?? noop}
        closeModal={p.closeModal}
      />
    );
  }

  it("shows the caller's parts, takes none of its own, and reports them once whole", () => {
    const onDone = vi.fn();
    const closeModal = vi.fn();
    const { ui, down, up } = host();
    const parts: ShComboKey[] = [{ button: "L4" }, { button: "OK", twice: true }];
    const view = render(withProvider(<Fed parts={[]} onDone={onDone} />, ui));
    expect(down(BUTTON_CODES.OK)).toBe(true);
    up(BUTTON_CODES.OK);
    expect(view.container.querySelector(".sh-combo__keys")?.children).toHaveLength(0);
    view.rerender(withProvider(<Fed parts={parts} onDone={onDone} closeModal={closeModal} />, ui));
    expect(view.container.querySelectorAll(".sh-combo__keys .sh-mark")).toHaveLength(2);
    expect(onDone).not.toHaveBeenCalled();
    view.rerender(
      withProvider(<Fed parts={parts} complete onDone={onDone} closeModal={closeModal} />, ui),
    );
    view.rerender(
      withProvider(<Fed parts={parts} complete onDone={onDone} closeModal={closeModal} />, ui),
    );
    expect(onDone).toHaveBeenCalledExactlyOnceWith(parts);
    expect(closeModal).toHaveBeenCalledTimes(1);
  });

  it("cancels on B alone while no part shows, and leaves B to the caller's combination", () => {
    const onDone = vi.fn();
    const onCancel = vi.fn();
    const alone = host();
    render(withProvider(<Fed parts={[]} onDone={onDone} onCancel={onCancel} />, alone.ui));
    alone.down(BUTTON_CODES.CANCEL);
    alone.up(BUTTON_CODES.CANCEL);
    expect(onCancel).toHaveBeenCalledTimes(1);
    const held = host();
    const view = render(
      withProvider(<Fed parts={[]} onDone={onDone} onCancel={onCancel} />, held.ui),
    );
    held.down(BUTTON_CODES.CANCEL);
    const parts: ShComboKey[] = [{ button: "CANCEL" }, { button: "R5" }];
    view.rerender(withProvider(<Fed parts={parts} onDone={onDone} onCancel={onCancel} />, held.ui));
    held.up(BUTTON_CODES.CANCEL);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
  });
});

describe("Dialog buttons", () => {
  it("runs the modal's actions through its own focus group", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(<ShModal title="T" actions={<ShButton onActivate={onActivate}>Go</ShButton>} />),
    );
    click(container.querySelector(".sh-modal__actions button"));
    expect(onActivate).toHaveBeenCalledTimes(1);
  });
});
