export const dateToken = /^\d{4}-\d{2}-\d{2}$/u;
const day = 86400000;
export function days(date: string): number {
  if (!dateToken.test(date)) return NaN;
  const millis = Date.parse(date + "T00:00:00Z");
  return Number.isFinite(millis) && new Date(millis).toISOString().slice(0, 10) === date
    ? millis / day
    : NaN;
}
export const dateAt = (start: string, offset: number): string =>
  new Date((days(start) + offset) * day).toISOString().slice(0, 10);

const englishDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const englishMonth = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

export const displayDate = (date: string, lang: "ja" | "en") =>
  lang === "ja"
    ? Number(date.slice(5, 7)) + "月" + Number(date.slice(8)) + "日"
    : englishDate.format(new Date(date + "T00:00:00Z"));

export function displayMonth(date: string, includeYear = false) {
  const parsed = new Date(date + "T00:00:00Z");
  return englishMonth.format(parsed) + (includeYear ? ` ${parsed.getUTCFullYear()}` : "");
}

export function englishAxisValue(unit: string, value: string) {
  if (/^[a-z]{3,}$/iu.test(unit) && unit.toLowerCase() !== "min") return `${unit} ${value}`;
  return value + unit;
}
