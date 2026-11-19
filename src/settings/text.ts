/** Text a plugin gives in its manifest: plain, or a map from language tags to text. */
export type ShLocalizedText = string | Readonly<Record<string, string>>;

const language = (tag: string) => tag.split("-")[0] ?? "";

/**
 * The plugin's own text for a language tag: the exact tag, else the first entry of the same
 * language, else `en-US`, else the first English entry, else the first entry. Tags compare without
 * regard to case; without a tag the choice starts at `en-US`. Plain text is returned as is.
 */
export function pickLocalizedText(text: ShLocalizedText | undefined, locale?: string): string {
  if (text === undefined) return "";
  if (typeof text === "string") return text;
  const entries = Object.entries(text).map(([tag, value]) => [tag.toLowerCase(), value] as const);
  const wanted = (locale ?? "en-US").toLowerCase();
  const find = (match: (tag: string) => boolean) => entries.find(([tag]) => match(tag))?.[1];
  return (
    find((tag) => tag === wanted) ??
    find((tag) => language(tag) === language(wanted)) ??
    find((tag) => tag === "en-us") ??
    find((tag) => language(tag) === "en") ??
    entries[0]?.[1] ??
    ""
  );
}
