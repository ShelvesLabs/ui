import { describe, expect, it, vi } from "vitest";
import { ShCardArrangement, ShCardLayer, ShLayerCard, createShLayerEntry } from "../src/card-layer";
import type { ShCardArrangementProps, ShCardLayerProps } from "../src/card-layer";
import { act } from "react";
import { key, readCss, render, withProvider } from "./helpers";

const NAMES = ["Starlit Harbor", "Low Orbit", "Paper Lanterns", "Tidewater", "Ember Trail", "Kite"];
const area = { document, left: 0, width: 505, height: 451 };
const space = { area: () => area, subscribe: () => () => {} };

const panel = (
  arrange: Partial<ShCardArrangementProps> = {},
  layer: Partial<ShCardLayerProps> = {},
  count = 6,
) =>
  render(
    withProvider(
      <ShCardLayer space={space} label="Suggestions" back={["right"]} {...layer}>
        <ShCardArrangement layout="panel" {...arrange}>
          {NAMES.slice(0, count).map((name) => (
            <ShLayerCard key={name} title="Recent" name={name} onActivate={() => {}} />
          ))}
        </ShCardArrangement>
      </ShCardLayer>,
    ),
  );

const cards = () => Array.from(document.querySelectorAll<HTMLElement>(".sh-layer-card"));

describe("Panel of cards", () => {
  it("holds one card or six in a column of its own, dense when asked", () => {
    for (const count of [1, 6]) {
      const { unmount } = panel({ dense: true, featured: true }, {}, count);
      expect(
        document.querySelectorAll(".sh-card-panel > .sh-card-arrangement__items"),
      ).toHaveLength(1);
      expect(cards()).toHaveLength(count);
      expect(document.querySelectorAll(".sh-layer-card__title")).toHaveLength(1);
      unmount();
    }
  });

  it("names itself over the cards, outside what scrolls, and is no stop there", () => {
    panel({ header: { name: "Suggestions", text: "Low Orbit is open" } });
    const header = document.querySelector(".sh-card-panel__header");
    expect(Array.from(header?.children ?? [], (el) => el.textContent)).toEqual([
      "Suggestions",
      "Low Orbit is open",
    ]);
    expect(header?.closest(".sh-card-arrangement__items")).toBeNull();
    expect(header?.querySelector("[tabindex]")).toBeNull();
  });

  it("has no header, nor an empty text, unless given", () => {
    const { unmount } = panel();
    expect(document.querySelector(".sh-card-panel__header")).toBeNull();
    unmount();
    panel({ header: { name: "Suggestions" } });
    expect(document.querySelector(".sh-card-panel__text")).toBeNull();
  });

  it("brings the card that takes the focus into view", () => {
    const entry = createShLayerEntry();
    panel({}, { entry });
    const shown = vi.fn();
    for (const card of cards()) card.scrollIntoView = (how) => shown(card.textContent, how);
    act(() => {
      entry.enter();
    });
    act(() => cards()[5]?.focus());
    expect(shown.mock.calls).toEqual([
      ["RecentStarlit Harbor", { block: "nearest" }],
      ["RecentKite", { block: "nearest" }],
    ]);
  });

  it("goes back from any of its cards", () => {
    const onBack = vi.fn();
    panel({}, { onBack });
    for (const card of cards()) key(card, "ArrowRight");
    expect(onBack).toHaveBeenCalledTimes(6);
  });

  it("draws a panel's column for no other layout", () => {
    for (const layout of ["stack", "list", "grid"] as const) panel({ layout });
    expect(document.querySelector(".sh-card-panel")).toBeNull();
  });
});

describe("Panel of cards styles", () => {
  const tokens = readCss("tokens.css");
  const base = readCss("base.css");

  it("takes 62 % of the space, between a card and a list, or all of a narrow one", () => {
    const [, least, share, most] =
      /--sh-layer-panel-width: clamp\(min\(100cqi, ([\d.]+)em\), ([\d.]+)cqi, ([\d.]+)em\);/
        .exec(tokens)
        ?.map(Number) ?? [];
    const width = (room: number, em = 16) =>
      Math.round(
        Math.max(
          Math.min(room, (least ?? 0) * em),
          Math.min((room * (share ?? 0)) / 100, (most ?? 0) * em),
        ),
      );
    expect([292, 303, 304, 505, 612, 932, 1572].map((room) => width(room))).toEqual([
      292, 303, 304, 313, 379, 520, 520,
    ]);
    expect([292, 455, 456, 932, 1572].map((room) => width(room, 24))).toEqual([
      292, 455, 456, 578, 780,
    ]);
  });

  it("draws nothing of its own by default and takes the pointer only on a card that acts", () => {
    expect(tokens).toMatch(/--sh-layer-panel-bg: transparent;/);
    expect(tokens).toMatch(/--sh-layer-panel-line: 0 solid transparent;/);
    expect(base).toMatch(
      /\.sh-card-panel \.sh-layer-card\.sh-focusable \{ pointer-events: auto; \}/,
    );
    expect(base).not.toMatch(/\.sh-card-panel \{[^}]*pointer-events/);
  });
});
