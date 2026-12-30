import { act, useState } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HostUiPort, ShColumnArea } from "../src";
import { ShCardArrangement, ShCardLayer, ShLayerCard, ShLayerFlyout } from "../src/card-layer";
import type { ShCardArrangementProps, ShCardLayerProps } from "../src/card-layer";
import { flyoutArea } from "../src/card-layer/flyout-space";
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

const box = (width: number, left = 0): ShColumnArea => ({ document, left, width, height: 451 });

function spaceOf(first: ShColumnArea) {
  let area = first;
  const listeners = new Set<() => void>();
  return {
    listeners,
    space: {
      area: () => area,
      subscribe(listener: () => void) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    },
    move(next: ShColumnArea) {
      area = next;
      act(() => {
        for (const listener of listeners) listener();
      });
    },
  };
}

// The widths the stylesheet gives the panel and the flyout, which jsdom does not resolve.
const sized = document.createElement("style");
const panelIs = (width: number) => {
  sized.textContent = `.sh-card-panel { width: ${width}px } .sh-layer-flyout { min-width: 192px; max-width: 360px }`;
};
beforeEach(() => {
  panelIs(313);
  document.head.appendChild(sized);
});
afterEach(() => sized.remove());

const NAMES = ["Low Orbit", "Tidewater", "Kite"];

interface Stage {
  layer?: Partial<ShCardLayerProps>;
  arrange?: Partial<ShCardArrangementProps>;
  names?: string[];
  content?: ReactNode;
}

function Layer(p: Stage & { space: ShCardLayerProps["space"] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ShCardLayer space={p.space} label="Suggestions" back={["right"]} {...p.layer}>
      <ShCardArrangement layout="panel" {...p.arrange}>
        {(p.names ?? NAMES).map((name) => (
          <ShLayerCard key={name} cardId={name} name={name} onActivate={() => setOpen(name)} />
        ))}
      </ShCardArrangement>
      <ShLayerFlyout card={open} label={`About ${open}`} onClose={() => setOpen(null)}>
        {p.content ?? <button type="button">{`Statistics of ${open}`}</button>}
      </ShLayerFlyout>
    </ShCardLayer>
  );
}

function stage(p: Stage = {}, ui?: HostUiPort) {
  const room = spaceOf(box(505));
  const drawn = render(withProvider(<Layer space={room.space} {...p} />, ui));
  return {
    ...room,
    ...drawn,
    change: (next: Stage) =>
      drawn.rerender(withProvider(<Layer space={room.space} {...p} {...next} />, ui)),
  };
}

const card = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(".sh-layer-card")).find(
    (el) => el.textContent === name,
  ) ?? null;
const flyout = () => document.querySelector<HTMLElement>(".sh-layer-flyout");
const place = () => {
  const style = flyout()?.querySelector<HTMLElement>(".sh-sidecar-column")?.style;
  return style && [style.left, style.width];
};
const settle = () => act(() => new Promise((done) => setTimeout(done, 0)));

async function open(name: string) {
  act(() => card(name)?.focus());
  click(card(name));
  await settle();
}

describe("Flyout's place", () => {
  const at = (width: number, panel: number, start = false) => {
    const area = flyoutArea(box(width, 10), panel, { least: 192, most: 360, start });
    return [area.left, area.width];
  };

  it("takes what the panel leaves, up to its most, against the panel", () => {
    expect(at(505, 313)).toEqual([10, 192]);
    expect(at(612, 379)).toEqual([10, 233]);
    expect(at(932, 520)).toEqual([62, 360]);
    expect(at(932, 520, true)).toEqual([530, 360]);
  });

  it("goes over the panel, in its box, where that is less than its least", () => {
    expect(at(292, 292)).toEqual([10, 292]);
    expect(at(504, 313)).toEqual([201, 313]);
    expect(at(504, 313, true)).toEqual([10, 313]);
  });

  it("compares whole pixels, so a fraction does not send it over", () => {
    expect(at(505.33, 313.6)[1]).toBe(313.6);
    expect(at(505.33, 313.45)[1]).toBeCloseTo(191.88);
    expect(at(505.33, 313.3)[1]).toBeCloseTo(192.03);
  });
});

describe("Layer flyout", () => {
  it("opens beside its card's panel with the focus on its first stop and marks the card", async () => {
    stage();
    expect(flyout()).toBeNull();
    await open("Tidewater");
    expect(place()).toEqual(["0px", "192px"]);
    expect(document.activeElement?.textContent).toBe("Statistics of Tidewater");
    expect(flyout()?.querySelector("[role='region']")?.getAttribute("aria-label")).toBe(
      "About Tidewater",
    );
    expect(NAMES.map((name) => card(name)?.getAttribute("aria-expanded"))).toEqual([
      null,
      "true",
      null,
    ]);
  });

  it("keeps the flyout beside a panel drawn in the flow of its element", async () => {
    const { move } = stage();
    move({ ...box(505), grows: true });
    await open("Tidewater");
    const layer = document.querySelector<HTMLElement>(".sh-sidecar-column");
    expect([layer?.style.position, layer?.style.height]).toEqual(["relative", "100%"]);
    expect(place()).toEqual(["0px", "192px"]);
    expect(flyout()?.querySelector<HTMLElement>(".sh-sidecar-column")?.style.position).toBe(
      "fixed",
    );
  });

  it("closes by Escape and by the panel's direction, back to its card and not out of the layer", async () => {
    const onBack = vi.fn();
    stage({ layer: { onBack } });
    for (const name of ["Escape", "ArrowRight"]) {
      await open("Tidewater");
      for (const other of ["ArrowLeft", "ArrowUp", "ArrowDown"]) key(document.activeElement, other);
      expect(flyout()).not.toBeNull();
      key(document.activeElement, name);
      expect(document.activeElement).toBe(card("Tidewater"));
      expect(card("Tidewater")?.hasAttribute("aria-expanded")).toBe(false);
      await settle();
      expect(flyout()).toBeNull();
    }
    expect(onBack).not.toHaveBeenCalled();
  });

  it("closes to the left for a panel at the start of its space", async () => {
    stage({ arrange: { edge: "start" } });
    await open("Kite");
    expect(place()).toEqual(["313px", "192px"]);
    key(document.activeElement, "ArrowRight");
    expect(document.activeElement).not.toBe(card("Kite"));
    key(document.activeElement, "ArrowLeft");
    expect(document.activeElement).toBe(card("Kite"));
  });

  it("leaves the arrows to a text field in it", async () => {
    stage({ content: <input aria-label="Note" /> });
    await open("Kite");
    key(document.activeElement, "ArrowRight");
    expect(document.activeElement?.getAttribute("aria-label")).toBe("Note");
  });

  it("closes by B and the panel's direction through the client, which hears neither", async () => {
    const onBack = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    stage(
      { layer: { onBack } },
      { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
    );
    const last = (match: (c: Recorded) => boolean) => [...calls].reverse().find(match);
    const send = (props: Recorded | undefined, handler: string, button: number) => {
      const { event, stop } = press(button);
      act(() => {
        (props?.[handler] as (e: unknown) => void)(event);
      });
      return vi.mocked(stop).mock.calls.length > 0;
    };
    await open("Tidewater");
    const body = last((c) => c.className === "sh-layer-flyout__body");
    expect(send(body, "onGamepadDirection", BUTTON_CODES.DIR_LEFT)).toBe(false);
    expect(send(body, "onGamepadDirection", BUTTON_CODES.DIR_RIGHT)).toBe(true);
    await settle();
    expect(flyout()).toBeNull();
    await open("Tidewater");
    const region = last((c) => c["aria-label"] === "About Tidewater");
    expect(send(region, "onButtonDown", BUTTON_CODES.CANCEL)).toBe(true);
    await settle();
    expect(flyout()).toBeNull();
    expect(onBack).not.toHaveBeenCalled();
  });

  it("gives the focus to the first card once its own has gone", async () => {
    const { change } = stage();
    await open("Tidewater");
    change({ names: ["Low Orbit", "Kite"] });
    expect(document.activeElement?.textContent).toBe("Statistics of Tidewater");
    key(document.activeElement, "Escape");
    expect(document.activeElement).toBe(card("Low Orbit"));
  });

  it("gives its place to another card's", async () => {
    stage();
    await open("Tidewater");
    await open("Kite");
    expect(document.querySelectorAll(".sh-layer-flyout")).toHaveLength(1);
    expect(document.activeElement?.textContent).toBe("Statistics of Kite");
    expect(card("Tidewater")?.hasAttribute("aria-expanded")).toBe(false);
    key(document.activeElement, "Escape");
    expect(document.activeElement).toBe(card("Kite"));
  });

  it("goes over the panel and back with what it holds as the space changes", async () => {
    const { move } = stage({ content: <input aria-label="Note" /> });
    await open("Kite");
    const field = document.activeElement as HTMLInputElement;
    field.value = "half a note";
    panelIs(292);
    move(box(292));
    expect(place()).toEqual(["0px", "292px"]);
    panelIs(520);
    move(box(932));
    expect(place()).toEqual(["52px", "360px"]);
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("half a note");
  });

  it("draws nothing without a panel of cards beside it", async () => {
    stage({ arrange: { layout: "stack" } });
    await open("Kite");
    expect(place()).toBeUndefined();
  });

  it("stays in the document until it has moved out, showing what it held", async () => {
    let end = () => {};
    const finished = new Promise<void>((done) => {
      end = done;
    });
    stage();
    await open("Kite");
    const root = flyout()?.querySelector(".sh-layer-flyout__root") as HTMLElement;
    root.getAnimations = () => [{ finished } as unknown as Animation];
    key(document.activeElement, "Escape");
    expect(document.activeElement).toBe(card("Kite"));
    await settle();
    expect(flyout()?.textContent).toBe("Statistics of Kite");
    await act(async () => end());
    await settle();
    expect(flyout()).toBeNull();
  });

  it("opens again from the same card while it moves out", async () => {
    stage();
    await open("Kite");
    const root = flyout()?.querySelector(".sh-layer-flyout__root") as HTMLElement;
    let end = () => {};
    const finished = new Promise<void>((done) => {
      end = done;
    });
    root.getAnimations = () => [{ finished } as unknown as Animation];
    key(document.activeElement, "Escape");
    await open("Kite");
    await act(async () => end());
    await settle();
    expect(document.activeElement?.textContent).toBe("Statistics of Kite");
    expect(card("Kite")?.getAttribute("aria-expanded")).toBe("true");
  });

  it("leaves nothing behind after ten times, in the document of the layer", async () => {
    // A window of its own, as the main window is to the Quick Access panel's.
    const frame = document.body.appendChild(document.createElement("iframe"));
    const doc = frame.contentDocument as Document;
    doc.head.appendChild(sized.cloneNode(true));
    const { space, listeners } = spaceOf({ ...box(505), document: doc });
    const recorded = recordListeners();
    const portal = (children: ReactNode, container: Element) => createPortal(children, container);
    const { unmount } = render(withProvider(<Layer space={space} layer={{ portal }} />));
    await settle();
    const [following, elements] = [listeners.size, doc.querySelectorAll("*").length];
    const kite = doc.querySelectorAll<HTMLElement>(".sh-layer-card")[2] ?? null;
    for (let time = 0; time < 10; time++) {
      act(() => kite?.focus());
      click(kite);
      await settle();
      expect(doc.activeElement?.textContent).toBe("Statistics of Kite");
      key(doc.activeElement, "Escape");
      await settle();
    }
    expect(listeners.size).toBe(following);
    expect(doc.querySelectorAll("*")).toHaveLength(elements);
    unmount();
    recorded.restore();
    frame.remove();
    expect(listeners.size).toBe(0);
    expect(recorded.added).toEqual([]);
  });
});

describe("Panel in layers", () => {
  const arrangement = () => document.querySelector<HTMLElement>(".sh-card-arrangement");

  it("opens a card's flyout by the direction away from the Quick Access panel", async () => {
    stage();
    act(() => card("Tidewater")?.focus());
    key(card("Tidewater"), "ArrowLeft");
    await settle();
    expect(document.activeElement?.textContent).toBe("Statistics of Tidewater");
    key(document.activeElement, "ArrowRight");
    await settle();
    expect(document.activeElement).toBe(card("Tidewater"));
    expect(flyout()).toBeNull();
  });

  it("opens it by right for a panel at the start of its space, and not by the other way", async () => {
    stage({ arrange: { edge: "start" }, layer: { back: ["left"] } });
    act(() => card("Kite")?.focus());
    key(card("Kite"), "ArrowRight");
    await settle();
    expect(document.activeElement?.textContent).toBe("Statistics of Kite");
  });

  it("opens nothing by a direction in the other layouts", async () => {
    stage({ arrange: { layout: "stack" } });
    act(() => card("Kite")?.focus());
    key(card("Kite"), "ArrowLeft");
    await settle();
    expect(card("Kite")?.hasAttribute("aria-expanded")).toBe(false);
  });

  it("folds the panel to its cards' media while the flyout is open", async () => {
    stage();
    expect(arrangement()?.hasAttribute("data-sh-folded")).toBe(false);
    await open("Kite");
    expect(arrangement()?.getAttribute("data-sh-folded")).toBe("true");
    key(document.activeElement, "Escape");
    expect(arrangement()?.hasAttribute("data-sh-folded")).toBe(false);
  });

  it("never folds a stack, a list or a grid", async () => {
    for (const layout of ["stack", "list", "grid"] as const) {
      const { unmount } = stage({ arrange: { layout } });
      await open("Kite");
      expect(arrangement()?.hasAttribute("data-sh-folded")).toBe(false);
      unmount();
    }
  });

  it("darkens its space only when asked", () => {
    const { change } = stage();
    const root = () => document.querySelector(".sh-card-layer");
    expect(root()?.classList.contains("sh-card-layer--dim")).toBe(false);
    change({ layer: { dim: true } });
    expect(root()?.classList.contains("sh-card-layer--dim")).toBe(true);
  });

  it("brings what sits above the flyout's first stop back into view with it", async () => {
    stage({
      content: (
        <>
          <div>Art and name</div>
          <button type="button">Today</button>
          <button type="button">Open statistics</button>
        </>
      ),
    });
    await open("Kite");
    const body = document.querySelector<HTMLElement>(".sh-layer-flyout__body") as HTMLElement;
    const toTop = vi.fn();
    body.scrollTo = toTop as unknown as typeof body.scrollTo;
    act(() => body.querySelectorAll("button")[1].focus());
    expect(toTop).not.toHaveBeenCalled();
    act(() => body.querySelector("button")?.focus());
    expect(toTop).toHaveBeenCalledExactlyOnceWith({ top: 0 });
  });

  it("folds and darkens by its own tokens", () => {
    const base = readCss("base.css");
    const tokens = readCss("tokens.css");
    expect(tokens).toContain("--sh-layer-fold-motion: 320ms ease-in-out;");
    expect(tokens).toContain("--sh-layer-dim: rgba(0, 0, 0, 0.4);");
    expect(base).toContain(
      "[data-sh-folded] > .sh-card-panel { width: var(--sh-layer-panel-rail); }",
    );
    expect(base).toContain(".sh-card-panel { transition: width var(--sh-layer-fold-motion); }");
    expect(base).toMatch(/\.sh-card-layer--dim\) \{ background: var\(--sh-layer-dim\);/);
  });
});

describe("Layer flyout styles", () => {
  const base = readCss("base.css");
  const tokens = readCss("tokens.css");

  it("takes its limits, its ground and its time from tokens", () => {
    expect(tokens).toMatch(/--sh-layer-flyout-min: 12em;/);
    expect(tokens).toMatch(/--sh-layer-flyout-max: 22\.5em;/);
    expect(base).toMatch(
      /\.sh-layer-flyout \{ min-width: var\(--sh-layer-flyout-min\); max-width: var\(--sh-layer-flyout-max\); \}/,
    );
    expect(base).toMatch(/animation: sh-flyout-in var\(--sh-layer-flyout-motion\);/);
    expect(readCss("tokens.css")).toContain("--sh-layer-flyout-motion: 320ms ease-in-out;");
  });

  it("moves by its transform and its opacity alone", () => {
    const frames = Array.from(base.matchAll(/@keyframes sh-flyout-\w+ \{ \w+ \{([^}]*)\}/g));
    expect(frames).toHaveLength(2);
    for (const [, body] of frames)
      expect(body?.match(/[\w-]+(?=: )/g)).toEqual(["opacity", "transform"]);
  });
});
