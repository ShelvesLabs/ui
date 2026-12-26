import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import { ShCardArrangement, ShCardLayer, ShLayerCard, createShLayerEntry } from "../src/card-layer";
import type { ShCardArrangementProps, ShCardLayerProps } from "../src/card-layer";
import { flyoutArea } from "../src/card-layer/flyout-space";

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

  // The panel's width as the browser resolves its token, which the first test holds to these numbers.
  const width = (room: number, em = 16) =>
    Math.max(Math.min(room, 19 * em), Math.min(room * 0.62, room - 12 * em, 32.5 * em));
  const widths = (rooms: number[], em?: number) => rooms.map((room) => Math.round(width(room, em)));

  it("takes 62 % of the space, between a card and a list, or all of a narrow one", () => {
    expect(tokens).toContain(
      "clamp(min(100cqi, 19em), min(62cqi, 100cqi - var(--sh-layer-flyout-min)), 32.5em);",
    );
    expect(tokens).toContain("--sh-layer-flyout-min: 12em;");
    expect(widths([292, 303, 304, 505, 612, 932, 1572])).toEqual([
      292, 303, 304, 313, 379, 520, 520,
    ]);
    expect(widths([292, 455, 456, 932, 1572], 24)).toEqual([292, 455, 456, 578, 780]);
  });

  it("gives up a little so a flyout still fits beside it, never under a card's width", () => {
    const beside = (room: number) => {
      const panel = width(room);
      const area = { document, left: 0, width: room, height: 451 };
      return flyoutArea(area, panel, { least: 192, most: 360, start: false }).left === 0;
    };
    const rooms = [505.33, 504.33, 500, 496, 495, 480];
    expect(widths(rooms)).toEqual([313, 312, 308, 304, 304, 304]);
    expect(rooms.map(beside)).toEqual([true, true, true, true, false, false]);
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
