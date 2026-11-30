// Dates as `YYYY-MM-DD` texts, counted in days since 1970-01-01 and read through UTC, so no time
// zone or daylight saving moves a day.
const DAY = 86_400_000;

const at = (day: number) => new Date(day * DAY);

// The day number of a `YYYY-MM-DD` date, or undefined for anything else, 2026-02-30 included.
export function dayOf(text: string | undefined): number | undefined {
  const m = text ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(text) : null;
  if (!m) return undefined;
  const time = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return at(time / DAY).getUTCDate() === Number(m[3]) ? time / DAY : undefined;
}

export const textOf = (day: number) => at(day).toISOString().slice(0, 10);

export function today(): number {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY;
}

export function monthOf(day: number): { first: number; length: number } {
  const d = at(day);
  return { first: day - d.getUTCDate() + 1, length: lengthOf(d) };
}

function lengthOf(d: Date): number {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
}

// The same day of the month `by` months away, or the month's last day when it is shorter.
export function addMonths(day: number, by: number): number {
  const d = at(day);
  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + by, 1));
  const date = Math.min(d.getUTCDate(), lengthOf(first));
  return Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), date) / DAY;
}

// 0 for Sunday to 6 for Saturday.
export const weekdayOf = (day: number) => at(day).getUTCDay();

export const sameMonth = (a: number, b: number) => monthOf(a).first === monthOf(b).first;

// Formats day numbers in the language, read in UTC as the days are counted.
export function dayFormat(locale: string | undefined, options: Intl.DateTimeFormatOptions) {
  const format = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
  return (day: number) => format.format(at(day));
}
