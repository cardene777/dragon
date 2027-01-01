import { nearest } from "../../nearest";
import { fail, isOneOf } from "../../read-kit";
import type { SourceLine } from "../../tokenize";
import type { NotationLang } from "../../words";
import { PAINT_COLORS, type BoxAppearance } from "./appearance";

export function paintValuesMessage(
  key: string,
  word: string,
  values: readonly string[],
  lang: NotationLang,
): string {
  const suggestion = nearest(word, values);
  return lang === "ja"
    ? key +
        " は " +
        values.join("、") +
        " のどれか" +
        (suggestion ? "。" + word + " は " + suggestion + " のことか" : "")
    : key +
        " must be one of " +
        values.join(", ") +
        (suggestion ? ". Did you mean " + suggestion + "?" : "");
}

export function appearanceValue<T extends string>(
  source: SourceLine,
  at: number,
  key: string,
  value: string,
  values: readonly T[],
  lang: NotationLang,
): T {
  if (!isOneOf(values, value)) throw fail(source, at, paintValuesMessage(key, value, values, lang));
  return value;
}

export function readBorder(
  source: SourceLine,
  at: number,
  value: string,
  lang: NotationLang,
): NonNullable<BoxAppearance["border"]> {
  const tokens = value.split(/\s+/u);
  const allowed = ["dashed", ...PAINT_COLORS] as const;
  const border: NonNullable<BoxAppearance["border"]> = {};
  for (const token of tokens) {
    const word = appearanceValue(source, at, "border", token, allowed, lang);
    if (word === "dashed" ? border.dashed : border.color)
      throw fail(
        source,
        at,
        lang === "ja"
          ? "border は色と dashed を1つずつ書ける"
          : "border takes one color and one dashed flag",
      );
    if (word === "dashed") border.dashed = true;
    else border.color = word;
  }
  return border;
}
