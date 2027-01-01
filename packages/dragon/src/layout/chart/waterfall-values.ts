/** ウォーターフォール図の、段ごとの始めと終わりの数。どの形で描いても同じ数を使う */
import { px } from "../../blocks/box/picture";
import type { ChartItem } from "../../blocks/chart-item/block";
import { chartUnit } from "../../blocks/chart-set/unit";
import { READER_LOOK } from "../../look/typography";
import type { ColorKey } from "../../look/values";
import type { DiagramModel } from "../../schema";
import type { NotationLang } from "../../words";
import { chartTable, declaredColors } from "./reader-values";

export interface WaterfallStep {
  item: ChartItem;
  index: number;
  value: number;
  /** 始めの数か終わりの数。間の段は増えた分か減った分 */
  whole: boolean;
  from: number;
  to: number;
  color: ColorKey;
}

export function waterfallValues(diagram: DiagramModel, lang: NotationLang) {
  const { items, unitLabel = "" } = diagram.chart!;
  const table = chartTable(diagram, lang);
  const colors = declaredColors(items);
  const last = items.length - 1;
  let sum = 0;
  const steps = table.rows.at(-1)!.map((value, index): WaterfallStep => {
    const whole = index === 0 || index === last;
    const from = whole ? 0 : sum;
    const to = whole ? value : sum + value;
    sum = to;
    const color = whole ? (colors[index] ?? "blue") : changeInk(value);
    return { item: items[index]!, index, value, whole, from, to, color };
  });
  const shown = (value: number) => table.text(value) + chartUnit(unitLabel);
  const reached = steps.flatMap(({ from, to }) => [from, to]);
  return {
    steps,
    shown,
    change: (value: number) => (value > 0 ? "+" : "") + shown(value),
    low: Math.min(0, ...reached),
    high: Math.max(0, ...reached),
  };
}
export type WaterfallValues = ReturnType<typeof waterfallValues>;

/** 増えた分は緑、減った分は赤の字で書く */
export const changeInk = (value: number): ColorKey => (value < 0 ? "rose" : "blue");

export const iconLead = (item: ChartItem) =>
  item.icon ? px(READER_LOOK.parts.box.icon + READER_LOOK.waterfall.iconGap) : 0;
