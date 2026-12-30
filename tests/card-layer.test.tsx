import { act } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { describe, expect, it, vi } from "vitest";
import * as main from "../src";
import type { ShColumnArea, ShMenuAction } from "../src";
import * as entry from "../src/card-layer";
import { ShCardArrangement, ShCardLayer, ShLayerCard, createShLayerEntry } from "../src/card-layer";
import type { ShCardArrangementProps, ShCardLayerProps } from "../src/card-layer";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  otherDocument,
  press,
  readCss,
  recordListeners,
  render,
  withProvider,
} from "./helpers";
import type { Recorded } from "./helpers";

// A space the test moves, as a host's does when the main window or the panel changes size.
function spaceOf(first: ShColumnArea | null) {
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
    move(next: ShColumnArea | null) {
      area = next;
      act(() => {
        for (const listener of listeners) listener();
      });
    },
  };
}

const box = (width: number, height: number, left = 0): ShColumnArea => ({
  document,
  left,
  width,
  height,
});

const NAMES = ["Starlit Harbor", "Low Orbit", "Paper Lanterns", "Tidewater", "Ember Trail", "Kite"];

const cards = (count: number, onActivate?: (name: string) => void) =>
  NAMES.slice(0, count).map((name) => (
    <ShLayerCard
      key={name}
      title="Recent"
      name={name}
      detail="Played most evenings this week"
      onActivate={onActivate && (() => onActivate(name))}
    />
  ));

type Layer = Partial<ShCardLayerProps> & { arrange?: Partial<ShCardArrangementProps> };

function layer(p: Layer, children: ReactNode = cards(3, () => {})) {
  const { space } = spaceOf(box(932, 800));
  return (
    <ShCardLayer space={space} label="Suggestions" back={["right"]} {...p}>
      <ShCardArrangement layout="stack" {...p.arrange}>
        {children}
      </ShCardArrangement>
    </ShCardLayer>
  );
}

const named = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(".sh-layer-card")).find((card) =>
    card.textContent?.includes(name),
  ) ?? null;

// The latest props the client's focus target got for a card.
const lastCard = (calls: Recorded[]) =>
  [...calls].reverse().find((c) => String(c.className).includes("sh-layer-card"));

const arrangement = () => document.querySelector<HTMLElement>(".sh-card-arrangement");

describe("Card layer entry", () => {
  it("offers the layer, the arrangement, the card and the way in, apart from the package", () => {
    expect(Object.keys(entry).sort()).toEqual([
      "ShCardArrangement",
      "ShCardLayer",
      "ShLayerCard",
      "ShLayerFlyout",
      "createShLayerEntry",
    ]);
    for (const name of Object.keys(entry)) expect(name in main).toBe(false);
  });
});

describe("Card layer", () => {
  it("fills the space it is given, of any size, lets the pointer through and follows it", () => {
    const { space, move } = spaceOf(box(932, 800));
    render(withProvider(<ShCardLayer space={space} label="Suggestions" />));
    for (const area of [box(800, 480), box(1572, 1080), box(426, 800, 0), box(932, 800)]) {
      move(area);
      const style = document.querySelector<HTMLElement>(".sh-sidecar-column")?.style;
      expect([style?.width, style?.height]).toEqual([`${area.width}px`, `${area.height}px`]);
      expect(style?.pointerEvents).toBe("none");
    }
    move(null);
    expect(document.querySelector(".sh-card-layer")).toBeNull();
  });

  it("takes no focus as it opens, and the way in moves it to the first card", () => {
    const cardsIn = createShLayerEntry();
    expect(cardsIn.enter()).toBe(false);
    const { unmount } = render(withProvider(layer({ entry: cardsIn })));
    expect(document.activeElement).toBe(document.body);
    act(() => {
      expect(cardsIn.enter()).toBe(true);
    });
    expect(document.activeElement).toBe(named("Starlit Harbor"));
    unmount();
    expect(cardsIn.enter()).toBe(false);
  });

  it("goes back by its direction from a card on that edge, and by Escape", () => {
    const onBack = vi.fn();
    render(withProvider(layer({ onBack })));
    expect(key(named("Low Orbit"), "ArrowRight").defaultPrevented).toBe(true);
    expect(key(named("Low Orbit"), "ArrowLeft").defaultPrevented).toBe(false);
    expect(onBack).toHaveBeenCalledOnce();
    key(named("Low Orbit"), "Escape");
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it("gives the focus back to where it was in its document without a way back", () => {
    const before = document.createElement("button");
    document.body.appendChild(before);
    before.focus();
    const cardsIn = createShLayerEntry();
    render(withProvider(layer({ entry: cardsIn })));
    act(() => {
      cardsIn.enter();
    });
    key(document.activeElement, "ArrowRight");
    expect(document.activeElement).toBe(before);
    before.remove();
  });

  it("takes B on a card through the client and leaves the other presses to it", () => {
    const onBack = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    render(
      withProvider(layer({ onBack }), {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      }),
    );
    const card = lastCard(calls);
    const down = card?.onGamepadDirection as (e: unknown) => boolean;
    expect(down(press(BUTTON_CODES.DIR_DOWN).event)).toBe(false);
    (card?.onButtonDown as (e: unknown) => void)(press(BUTTON_CODES.CANCEL).event);
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("draws in another document through the caller's portal and leaves nothing behind", () => {
    const other = otherDocument();
    const { space, listeners } = spaceOf({ ...box(932, 800), document: other.doc });
    const recorded = recordListeners();
    const { unmount } = render(
      withProvider(
        <ShCardLayer
          space={space}
          label="Suggestions"
          portal={(children: ReactNode, container: Element) => createPortal(children, container)}
        >
          <ShCardArrangement layout="list">{cards(2, () => {})}</ShCardArrangement>
        </ShCardLayer>,
      ),
    );
    expect(other.doc.querySelectorAll(".sh-layer-card")).toHaveLength(2);
    unmount();
    recorded.restore();
    expect(other.doc.body.children).toHaveLength(1);
    expect(listeners.size).toBe(0);
    expect(recorded.added).toEqual([]);
  });
});

describe("Card arrangement", () => {
  it("sets the cards out by layout, the first one leading when featured", () => {
    for (const layout of ["stack", "list", "grid"] as const) {
      const { unmount } = render(withProvider(layer({ arrange: { layout, featured: true } })));
      expect(arrangement()?.getAttribute("data-sh-arrange")).toBe(layout);
      expect(named("Starlit Harbor")?.hasAttribute("data-sh-featured")).toBe(true);
      expect(named("Low Orbit")?.hasAttribute("data-sh-featured")).toBe(false);
      unmount();
    }
  });

  it("counts the grid's rows and columns without the featured card", () => {
    const shape = (count: number, featured = false, columns?: number) => {
      const { unmount } = render(
        withProvider(layer({ arrange: { layout: "grid", featured, columns } }, cards(count))),
      );
      const style = arrangement()?.style;
      const got = [
        style?.getPropertyValue("--sh-layer-cols"),
        style?.getPropertyValue("--sh-layer-rows"),
      ];
      unmount();
      return got.join("x");
    };
    expect([shape(3), shape(4), shape(5), shape(6)]).toEqual(["3x1", "2x2", "3x2", "3x2"]);
    expect([shape(4, true), shape(6, false, 2)]).toEqual(["3x1", "2x3"]);
  });

  it("leaves a grid only from the cards on the edge of its back direction", () => {
    const onBack = vi.fn();
    render(
      withProvider(
        layer(
          { onBack, arrange: { layout: "grid" } },
          cards(6, () => {}),
        ),
      ),
    );
    for (const name of ["Starlit Harbor", "Low Orbit", "Tidewater"]) key(named(name), "ArrowRight");
    expect(onBack).not.toHaveBeenCalled();
    key(named("Paper Lanterns"), "ArrowRight");
    key(named("Kite"), "ArrowRight");
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it("puts a featured card on a row of its own above the grid", () => {
    const onBack = vi.fn();
    const arrange = { layout: "grid", featured: true } as const;
    render(
      withProvider(
        layer(
          { onBack, back: ["right", "up"], arrange },
          cards(4, () => {}),
        ),
      ),
    );
    key(named("Low Orbit"), "ArrowUp");
    expect(onBack).not.toHaveBeenCalled();
    key(named("Starlit Harbor"), "ArrowUp");
    key(named("Tidewater"), "ArrowRight");
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it("makes the stack and the list dense, never the grid, keeping the leading card's title", () => {
    render(withProvider(layer({ arrange: { layout: "list", dense: true, featured: true } })));
    expect(arrangement()?.hasAttribute("data-sh-dense")).toBe(true);
    expect(named("Starlit Harbor")?.querySelector(".sh-layer-card__title")).not.toBeNull();
    expect(named("Low Orbit")?.querySelector(".sh-layer-card__title")).toBeNull();
    render(withProvider(<ShCardArrangement layout="grid" dense />));
    const grid = document.querySelector("[data-sh-arrange='grid']");
    expect(grid?.hasAttribute("data-sh-dense")).toBe(false);
    expect(grid?.getAttribute("data-sh-text")).toBe("below");
  });

  it("keeps the stack to the panel's side, or to the other one", () => {
    render(withProvider(layer({ arrange: { edge: "start" } })));
    expect(arrangement()?.getAttribute("data-sh-edge")).toBe("start");
  });
});

describe("Layer card", () => {
  it("only shows without an action, never a focus stop", () => {
    render(withProvider(layer({}, cards(1))));
    const card = named("Starlit Harbor");
    expect(card?.getAttribute("role")).toBe("note");
    expect(card?.hasAttribute("tabindex")).toBe(false);
  });

  it("sets the name and the detail on one line each, to move while it has the focus", () => {
    render(withProvider(layer({})));
    const card = named("Low Orbit");
    expect(card?.querySelector(".sh-layer-card__name.sh-scrolling-text")?.textContent).toBe(
      "Low Orbit",
    );
    expect(card?.querySelector(".sh-layer-card__detail.sh-scrolling-text")).not.toBeNull();
  });

  it("takes A and opens its menu from the options button", () => {
    const onActivate = vi.fn();
    const menu: ShMenuAction[] = [{ id: "hide", label: "Hide", onSelect: () => {} }];
    const { MockFocusable, calls } = createMockFocusable();
    render(
      withProvider(
        <ShLayerCard name="Kite" onActivate={onActivate} menu={menu} optionsLabel="Options" />,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    click(named("Kite"));
    expect(onActivate).toHaveBeenCalledOnce();
    const card = lastCard(calls);
    expect(card?.onOptionsActionDescription).toBe("Options");
    act(() => (card?.onOptionsButton as () => void)());
    expect(document.querySelector("[role='menu']")?.getAttribute("aria-label")).toBe("Kite");
  });
});

describe("Card layer styles", () => {
  const base = readCss("base.css");
  const tokens = readCss("tokens.css");

  // A token's width as the browser resolves it where the arrangement uses it: `cqi` against the
  // arrangement's inline size, `em` against the cards' text size.
  const resolved = (name: string, room: { inline: number; em: number }) => {
    const value = new RegExp(`--sh-layer-${name}: min\\(([^;]+)\\);`).exec(tokens)?.[1] ?? "";
    const lengths = value.split(", ").map((part) => {
      const [, amount, unit] = /^([\d.]+)(cqi|em)$/.exec(part) ?? [];
      return Number(amount) * (unit === "em" ? room.em : room.inline / 100);
    });
    return Math.min(...lengths);
  };

  it("sizes the cards by the interface's text, never past the space", () => {
    const WIDTHS = ["stack-width", "featured-width", "list-width", "block-max", "featured-min"];
    // The box in CSS pixels at two widths, and the text at two sizes. The list and the grid sit a
    // gap inside the box, the stack at its edge.
    const cases = [
      { box: 490, em: 16, stack: [280, 340], inside: [458, 220, 360] },
      { box: 1434, em: 16, stack: [280, 340], inside: [520, 220, 360] },
      { box: 1434, em: 24, stack: [420, 510], inside: [780, 330, 540] },
      { box: 240, em: 16, stack: [240, 240], inside: [208, 208, 208] },
    ];
    for (const { box, em, stack, inside } of cases) {
      const widths = WIDTHS.map((name, at) =>
        resolved(name, { inline: at < 2 ? box : box - 32, em }),
      );
      expect(widths, `${box} at ${em}px`).toEqual([...stack, ...inside]);
    }
    expect(tokens).toMatch(/--sh-layer-gap: 16px;/);
    expect(base).toMatch(/\.sh-card-arrangement \{[^}]*container-type: size;/);
    // The stack takes its cards' height where the layer has none to give.
    expect(base).toMatch(/\[data-sh-arrange="stack"\] \{[^}]*container-type: inline-size;/);
    expect(base).toMatch(/--sh-layer-block: min\(var\(--sh-layer-block-max\), calc\(\(100cqi/);
    expect(base).toMatch(/calc\(\(100cqb - [^;]*\/ var\(--sh-layer-tall\)\)\)/);
  });

  it("fills the column's box down to the arrangement", () => {
    expect(base).toMatch(
      /:where\(\[data-sh-plugin\]\.sh-sidecar-column__root\) \{ height: 100%; \}/,
    );
    expect(base).toMatch(/\.sh-card-layer__cards \{ height: 100%; \}/);
  });

  it("lets the pointer through and sets the leading card apart by a ring, not a strip", () => {
    expect(base).toMatch(/\.sh-layer-card \{[^}]*pointer-events: none/);
    expect(base).toMatch(/\.sh-layer-card\[data-sh-featured\] \{[^}]*--sh-layer-ring: 0 0 0 1px/);
    expect(base).not.toMatch(/sh-layer-card[^{]*\{[^}]*border-(left|inline-start):/);
  });
});
describe("A card with something attached", () => {
  it("draws it inside the card, under its body, as or without a focus stop", () => {
    const { container } = render(
      withProvider(
        <ShCardArrangement layout="list">
          <ShLayerCard
            name="Saltwind Harbor"
            onActivate={() => undefined}
            attached={<i>strip</i>}
          />
          <ShLayerCard name="Tidebound" attached={<i>note</i>} />
          <ShLayerCard name="Quiet Orbit" />
        </ShCardArrangement>,
      ),
    );
    const cards = Array.from(container.querySelectorAll(".sh-layer-card"));
    expect(cards[0]?.lastElementChild?.className).toBe("sh-layer-card__attached");
    expect(cards[0]?.querySelector(".sh-layer-card__attached")?.textContent).toBe("strip");
    expect(cards[1]?.querySelector(".sh-layer-card__attached")?.textContent).toBe("note");
    expect(cards[2]?.querySelector(".sh-layer-card__attached")).toBeNull();
  });
});
