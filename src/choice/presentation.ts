/**
 * How a row offers its choice: in the `menu` its value box opens, `inline` as buttons on the row,
 * or `auto`, inline for two or three short options and in the menu otherwise.
 */
export type ShChoicePresentation = "menu" | "inline" | "auto";

// What stays inline by itself: at most three labels of 12 characters each, 20 in all.
const isShort = (labels: readonly string[]) => {
  const lengths = labels.map((label) => Array.from(label).length);
  return lengths.length <= 3 && Math.max(...lengths) <= 12 && lengths.reduce((a, b) => a + b) <= 20;
};

/** Whether a choice among `labels` is drawn on its row. It reads the texts alone, so the answer is
 *  the same at every width. */
export function sitsInline(labels: readonly string[], presentation?: ShChoicePresentation) {
  if (labels.length < 2 || labels.length > 4) return false;
  return presentation === "inline" || (presentation === "auto" && isShort(labels));
}
