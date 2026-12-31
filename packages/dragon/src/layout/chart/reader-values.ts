import type { FillPattern } from "../../blocks/chart-item/block";
import { CHART_NONE, CHART_NONE_NAME } from "../../blocks/chart-item/read";
import type { ColorKey } from "../../look/values";
import { paintColorOf } from "../../look/color-role";
import { READER_LOOK } from "../../look/typography";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";

type Item = NonNullable<DiagramModel["chart"]>["items"][number];

/** 段ごとの値の表。値を書かない段は前の段の値を継ぎ、値を1つも書かない段は並べない */
export function chartTable(
  diagram: DiagramModel,
  lang: NotationLang,
): {
  items: readonly Item[];
  titles: string[];
  rows: number[][];
  text: (value: number) => string;
} {
  const declared = diagram.chart!.items;
  const hasNone =
    !declared.some((item) => item.id === CHART_NONE) &&
    diagram.steps.some(({ events }) =>
      events.some((event) => event.type === "set" && "item" in event && event.item === CHART_NONE),
    );
  const items: readonly Item[] = hasNone
    ? [...declared, { id: CHART_NONE, name: CHART_NONE_NAME[lang], color: "slate" }]
    : declared;
  const indices = new Map(items.map((item, index) => [item.id, index]));
  const now = items.map(() => 0);
  const titles: string[] = [];
  const rows: number[][] = [];
  let places = 0;
  for (const step of diagram.steps) {
    const sets = step.events.filter((event) => event.type === "set" && "item" in event);
    for (const event of sets) {
      if (event.type !== "set" || !("item" in event)) continue;
      const index = indices.get(event.item);
      if (index === undefined) continue;
      now[index] = event.value;
      places = Math.max(places, String(event.value).split(".")[1]?.length ?? 0);
    }
    if (!sets.length) continue;
    titles.push(step.title);
    rows.push([...now]);
  }
  return {
    items,
    titles,
    rows: rows.length ? rows : [now],
    text: (value) =>
      value.toLocaleString("en-US", {
        minimumFractionDigits: places,
        maximumFractionDigits: places,
      }),
  };
}

/** 値を全部含む目盛り。間は1、2、2.5、5の10倍ずつから、`most` 本に収まる一番細かい物を選ぶ */
export function scaleTicks(values: readonly number[], most: number, close = false): number[] {
  const low = close ? Math.min(...values) : Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const raw = (high - low || (close ? high / 10 : 0)) / most || 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].find((k) => k * power >= raw * (1 - 1e-9)) ?? 10) * power;
  const from = Math.max(
    close ? 0 : -Infinity,
    (close ? Math.ceil(low / step - 1e-9) - 1 : Math.floor(low / step + 1e-9)) * step,
  );
  const to = Math.max(step, Math.ceil(high / step - 1e-9) * step);
  return Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) =>
    Number((from + i * step).toFixed(10)),
  );
}

export function narrowLineRange(values: readonly number[]): boolean {
  const low = Math.min(...values);
  const high = Math.max(...values);
  return low > 0 && high >= low && low >= high * 0.75;
}

/** 書いた色はそのまま使い、書いていない項目には塗らない */
export const declaredColors = (items: readonly Item[]): (ColorKey | undefined)[] =>
  items.map((item) => paintColorOf(item.color));

/** 項目ごとに違う色を配る。書いた色を先に取り、残りの項目へ、まだ使っていない色を順に配る */
export function distinctColors(items: readonly Item[]): ColorKey[] {
  const declared = declaredColors(items);
  const used = new Set(declared.filter((color) => color !== undefined));
  const free = READER_LOOK.series.filter((color) => !used.has(color));
  let next = 0;
  return declared.map(
    (color) => color ?? free[next++] ?? READER_LOOK.series[next % READER_LOOK.series.length]!,
  );
}

/** 色が一回りした後の項目か。同じ色が2度目に出る項目は、斜線や印の形を変えて見分ける */
export const secondRound = (colors: readonly (ColorKey | undefined)[]): boolean[] =>
  colors.map((color, i) => color !== undefined && colors.indexOf(color) < i);

/** 1段だけの棒は、指定がなければ緑で揃え、指定があれば書いた項目だけを目立たせる */
export function seriesColors(items: readonly Item[], single = false): (ColorKey | undefined)[] {
  if (!single) return distinctColors(items);
  const declared = declaredColors(items);
  const hasColor = items.some((item) => item.id !== CHART_NONE && item.color !== undefined);
  return hasColor ? declared : items.map((item) => (item.id === CHART_NONE ? "slate" : "blue"));
}

/** 値の塗り。色を書いていない項目と灰色の項目は砂色で塗る */
export const valueFace = (color: ColorKey | undefined) =>
  color === undefined || color === "slate"
    ? { tone: "sand" as const }
    : { role: color, tone: "role" as const };

type Weave = Pick<Item, "pattern">;

/** 塗りの模様。項目、図の順に書いた物を使い、どちらにも無ければ斜線。色が2度目に出る項目 (`again`) は、模様の有無を逆にして見分ける */
export const patternOf = (chart: Weave, item: Weave, again = false): FillPattern => {
  const whole = chart.pattern ?? "stripes";
  return item.pattern ?? (again ? (whole === "none" ? "stripes" : "none") : whole);
};

export const valueWeave = (chart: Weave, item: Weave, again = false) => ({
  quantity: "face" as const,
  pattern: patternOf(chart, item, again),
});

/** 見分け方の四角の塗り。色を書いていない項目と灰色の項目は、棒と同じ砂色で塗る */
export const legendSwatch = (color: ColorKey | undefined): Exclude<ColorKey, "slate"> | "sand" =>
  color === undefined || color === "slate" ? "sand" : color;
