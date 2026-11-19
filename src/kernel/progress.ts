// The value held between zero and the maximum, and its share of the maximum in percent.
export function progressShare(value: number, max: number): [held: number, percent: number] {
  const held = Math.min(Math.max(value, 0), Math.max(max, 0));
  return [held, max > 0 ? (held / max) * 100 : 0];
}
