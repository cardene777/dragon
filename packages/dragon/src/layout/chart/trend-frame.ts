/**
 * 折れ線グラフの、書かない欄の決め方と、紙の上の場所。
 *
 * 項目の描き方 (`draw`) と点の形 (`mark`)、図の線の形 (`curve`) と名前の出し方 (`tag`) と地 (`back`) と目盛り (`axis`) を
 * ここで1つに決め、描く所は書いた値と決めた値を見分けない。
 */
import { measured, pictureTop, px } from "../../blocks/box/picture";
import type { ItemDraw, ItemMark } from "../../blocks/chart-item/block";
import { chartUnit } from "../../blocks/chart-set/unit";
import type { Point } from "../scene";
import { READER_LOOK } from "../../look/typography";
import type { NotationLang } from "../../words";
import type { DiagramModel } from "../../schema";
import { apart } from "../apart";
import {
  chartTable,
  declaredColors,
  distinctColors,
  narrowLineRange,
  scaleTicks,
  secondRound,
} from "./reader-values";

export const WRITTEN: readonly ItemMark[] = ["circle", "box", "text"];
/** いちばん見せたい項目と、ほかの項目の、書かない時の点の形 */
const LEAD_MARK: Record<ItemDraw, ItemMark> = {
  line: "box",
  area: "text",
  ribbon: "text",
  bar: "text",
};
const REST_MARK: Record<ItemDraw, ItemMark> = {
  line: "dot",
  area: "dot",
  ribbon: "none",
  bar: "none",
};

export function trendFrame(diagram: DiagramModel, lang: NotationLang) {
  const R = READER_LOOK.trend;
  const { unitLabel = "", curve = "straight", back = "sheet", ...chart } = diagram.chart!;
  const { items, titles, rows, text } = chartTable(diagram, lang);
  const unit = chartUnit(unitLabel);
  const last = rows.length - 1;
  const strips = back === "strips";
  const axis = chart.axis !== "off";
  // 1本だけの図は、題が名前の代わりになる
  const tag = chart.tag ?? (items.length > 1 ? "box" : "none");

  // 見せたい項目は、印を書いた項目か、1つだけ色を書いた項目。灰色は目立たせない色なので数えない
  const starred = items.findIndex((item) => item.main);
  const bright = declaredColors(items).map((color) => color !== undefined && color !== "slate");
  const lead = Math.max(0, starred < 0 ? bright.indexOf(true) : starred);
  const picked = items.length === 1 || starred >= 0 || bright.filter(Boolean).length === 1;
  const colors = distinctColors(items);
  const draws = items.map((item): ItemDraw => item.draw ?? "line");

  const ends = items.map((_, i) => text(rows[last]![i]!) + unit);
  const nameW = Math.max(...items.map((item) => measured(item.name, "name")));
  const endW = Math.max(...ends.map((end) => measured(end, "name")));
  const iconW = items.some((item) => item.icon) ? px(R.icon) : 0;
  const tagW = {
    box: iconW + nameW + endW + px(R.tagPad * 2 + R.tagGap),
    icon: px(R.badge + R.badgeGap) + Math.max(nameW, endW),
    legend: 0,
    none: 0,
  }[tag];
  const tagH = px({ box: R.tag, icon: R.badge, legend: 0, none: 0 }[tag]);

  const w = px(READER_LOOK.width);
  const pad = px(READER_LOOK.padding);
  const top = pictureTop();
  const tagX = w - pad - px(R.tagInset) - tagW;
  const right = tagW ? tagX - px(R.lead) : w - pad - (strips ? 0 : px(R.inset));
  const values = rows.flat();
  const close = chart.axis !== "zero" && !draws.includes("bar") && narrowLineRange(values);
  const ticks = scaleTicks(values, R.ticks, close);
  const [low, high] =
    axis || close ? [ticks[0]!, ticks.at(-1)!] : [Math.min(0, ...values), Math.max(...values) || 1];
  const tickText = (value: number) => value.toLocaleString("en-US") + (value ? unit : "");
  const tickW = axis ? Math.max(...ticks.map((v) => measured(tickText(v), "note"))) : 0;
  const left = pad + (strips ? 0 : px(R.inset)) + (axis ? tickW + px(R.tickGap) : 0);
  const between = strips ? px(R.between) : 0;
  const pitch = (right - left + between) / rows.length;
  const x = (k: number) => left + pitch * k + (pitch - between) / 2;
  const y0 = top + px(axis ? R.inset : R.head);
  const y1 = y0 + px(R.height);
  const y = (value: number) => y1 - ((value - low) / (high - low)) * (y1 - y0);
  const bottom = y1 + px(R.foot);

  // 棒の項目は、1つの段の中で横に並べる
  const barred = items.flatMap((_, i) => (draws[i] === "bar" ? [i] : []));
  const share = (pitch - between) * R.share - px(R.barGap) * (barred.length - 1);
  const barW = Math.min(px(R.widest), share / Math.max(1, barred.length));
  const across = (i: number, k: number) => {
    const turn = barred.indexOf(i);
    return turn < 0 ? x(k) : x(k) + (barW + px(R.barGap)) * (turn - (barred.length - 1) / 2);
  };
  const paths = items.map((_, i) => rows.map((row, k): Point => [across(i, k), y(row[i]!)]));
  /** 名前へ向かう線が出る所。棒は右の辺から、ほかは終わりの点から出る */
  const exits = items.map((_, i): Point => {
    const [endX, endY] = paths[i]![last]!;
    if (draws[i] !== "bar") return [endX, endY];
    return [endX + barW / 2, Math.min(y1 - px(R.least), endY + px(R.barRadius + R.touch))];
  });
  const seats = apart(
    exits.map(([, at]) => at),
    exits.map(() => tagH),
    px(R.tagBetween),
    top + px(R.inset),
    y1,
  );

  // 数が段の幅に入らない図は、数の代わりに点を打つ
  const marks = items.map((item, i): ItemMark => {
    const mark = item.mark ?? (picked && i === lead ? LEAD_MARK : REST_MARK)[draws[i]!];
    const wide = Math.max(...rows.map((row) => measured(text(row[i]!), "name")));
    return WRITTEN.includes(mark) && wide + px(R.clear) >= pitch ? "dot" : mark;
  });

  return {
    low,
    ...{
      items,
      titles,
      rows,
      text,
      unit,
      last,
      curve,
      tag,
      strips,
      axis,
      lead,
      colors,
      draws,
      marks,
    },
    ...{ w, pad, top, bottom, left, right, between, pitch, x, y, y0, y1, ticks, tickText },
    ...{ paths, exits, seats, barred, barW, ends, iconW, tagW, tagH, tagX },
    /** 同じ色が2度目に出る項目。点の形と名前の斜線で見分ける */
    second: secondRound(colors),
  };
}
export type TrendFrame = ReturnType<typeof trendFrame>;
