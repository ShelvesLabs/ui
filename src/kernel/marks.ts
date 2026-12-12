/** A controller button by the contract's name for it, or `STEAM`; the stick clicks and the back
 *  buttons, which the contract does not name, go by the label printed on the Deck. */
export type ShMarkButton =
  | "OK"
  | "CANCEL"
  | "SECONDARY"
  | "OPTIONS"
  | "DIR_UP"
  | "DIR_DOWN"
  | "DIR_LEFT"
  | "DIR_RIGHT"
  | "BUMPER_LEFT"
  | "BUMPER_RIGHT"
  | "TRIGGER_LEFT"
  | "TRIGGER_RIGHT"
  | "SELECT"
  | "START"
  | "STEAM"
  | "L3"
  | "R3"
  | "L4"
  | "R4"
  | "L5"
  | "R5";

// The library's own drawings, one outline path each on a grid 24 high: a circle for the face
// buttons, a rounded rectangle for the shoulders, a rounded square for the directions, a wide circle
// for the stick clicks, a slanted plate for the back buttons and a pill for the rest. The letters
// are strokes of the drawing, never text.
const CIRCLE = "M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 1 1 0-19";
const SQUARE = "M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z";
const SHOULDER = "M7 3.5h18a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z";
const PILL = "M10 4.5h12a7.5 7.5 0 0 1 0 15H10a7.5 7.5 0 0 1 0-15z";
const STICK = "M16 2.5a12 9.5 0 1 1 0 19 12 9.5 0 1 1 0-19";
const PLATE =
  "M9 3.5h17a3 3 0 0 1 2.9 3.8l-2.6 10a3 3 0 0 1-2.9 2.2H6a3 3 0 0 1-2.9-3.8l2.6-10A3 3 0 0 1 9 3.5z";
const LONG_PILL = "M10 4.5h24a7.5 7.5 0 0 1 0 15H10a7.5 7.5 0 0 1 0-15z";
const L = "M10 8v8h4";
const R = "M10 16V8h2.8a2.2 2.2 0 0 1 0 4.4H10m2.6 0 2.4 3.6";
const ONE = "M18 9.5 20 8v8";
const TWO = "M17.6 9.6a2.1 2.1 0 0 1 4.2.2c0 1.7-4.4 3.7-4.4 6.2h4.6";
const THREE = "M17.6 8h4.2l-2.3 3.1a2.45 2.45 0 1 1-2.1 4.1";
const FOUR = "M20.8 16V8l-3.6 5.6h5";
const FIVE = "M21.8 8h-3.7l-.5 3.4a2.45 2.45 0 1 1-.3 4.1";

// Each mark's width on its 24-high grid and its path.
export const BUTTON_MARKS: Readonly<Record<ShMarkButton, readonly [width: number, path: string]>> =
  {
    OK: [24, `${CIRCLE}M8.5 16.5 12 7.5l3.5 9M9.8 13.4h4.4`],
    CANCEL: [24, `${CIRCLE}M9 16.5V7.5h3.4a2.2 2.2 0 0 1 0 4.4H9h3.9a2.3 2.3 0 0 1 0 4.6H9`],
    SECONDARY: [24, `${CIRCLE}M8.8 7.5l6.4 9m0-9-6.4 9`],
    OPTIONS: [24, `${CIRCLE}M8.8 7.5 12 12l3.2-4.5M12 12v4.5`],
    DIR_UP: [24, `${SQUARE}M12 16.5v-9M8.5 11 12 7.5l3.5 3.5`],
    DIR_DOWN: [24, `${SQUARE}M12 7.5v9M8.5 13l3.5 3.5 3.5-3.5`],
    DIR_LEFT: [24, `${SQUARE}M16.5 12h-9M11 8.5 7.5 12l3.5 3.5`],
    DIR_RIGHT: [24, `${SQUARE}M7.5 12h9M13 8.5l3.5 3.5-3.5 3.5`],
    BUMPER_LEFT: [32, SHOULDER + L + ONE],
    BUMPER_RIGHT: [32, SHOULDER + R + ONE],
    TRIGGER_LEFT: [32, SHOULDER + L + TWO],
    TRIGGER_RIGHT: [32, SHOULDER + R + TWO],
    SELECT: [32, `${PILL}M11 10h6v5h-6zM15 10V8h6v5h-4`],
    START: [32, `${PILL}M11 9h10M11 12h10M11 15h10`],
    STEAM: [
      44,
      `${LONG_PILL}M13.5 8.5h-4V12h4v3.5h-4M15 8.5h4M17 8.5v7M24 8.5h-3.5v7H24M20.5 12h3` +
        "M25.5 15.5l2-7 2 7M26.1 13.3h2.8M31 15.5v-7l2.25 4 2.25-4v7",
    ],
    L3: [32, STICK + L + THREE],
    R3: [32, STICK + R + THREE],
    L4: [32, PLATE + L + FOUR],
    R4: [32, PLATE + R + FOUR],
    L5: [32, PLATE + L + FIVE],
    R5: [32, PLATE + R + FIVE],
  };
