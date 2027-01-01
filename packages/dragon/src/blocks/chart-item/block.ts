/**
 * 量の図の項目のブロック (#3560)。
 *
 * 量の図の部品 (`only: chart`)。最初の `step` より前の `item <名札> as <名前> [color: <色>]` の行で、割合か量を比べる項目を宣言する。
 * `as` を書かない項目は名札を名前にし、`color` を書かない項目には宣言した順に色の役を配る。項目は 1 つ以上、`CHART_ITEMS_MOST` 個まで書ける。
 * 行の頭の語 `item` は列の図のチップのブロックが持つ語なので、量の図の `item` の行はこのブロックが行の形 (`lines`) で読み、ほかの種類の図の `item` の行の読み方を変えない。
 * 量の図の決まり (書けない行と線を断る、項目が要る) もこのブロックの読み方が持つ。
 */
import type { Block } from "../block";
import type { Color } from "../color/block";

/** 1 つの量の図に書ける項目の数の上限。それより多い項目は「その他」にまとめず、誤りで止める */
export const CHART_ITEMS_MOST = 8;
export const WATERFALL_ITEMS_MOST = 10;

/** 塗りの模様。順に、斜線、点、格子、横線、模様なし */
export const FILL_PATTERNS = ["stripes", "dots", "grid", "lines", "none"] as const;
export type FillPattern = (typeof FILL_PATTERNS)[number];

export const PATTERN_CHART_SHAPES = [
  "donut",
  "line",
  "bar",
  "column",
  "funnel",
  "waterfall",
] as const;

/** 折れ線の図での項目の描き方。順に、線を上の辺に持つ面、線だけ、縁の付いたリボン、棒 */
export const ITEM_DRAWS = ["area", "line", "ribbon", "bar"] as const;
export type ItemDraw = (typeof ITEM_DRAWS)[number];

/** 折れ線の図での点の形。順に、数を書いた丸、数を書いた札、点と数、小さい点、点なし */
export const ITEM_MARKS = ["circle", "box", "text", "dot", "none"] as const;
export type ItemMark = (typeof ITEM_MARKS)[number];

/** 量の図の項目。`name` は凡例と棒の左に出す名前で、`color` を書かない項目は宣言した順に色の役を配る */
export interface ChartItem {
  id: string;
  name: string;
  color?: Color;
  main?: boolean;
  icon?: string;
  pattern?: FillPattern;
  draw?: ItemDraw;
  mark?: ItemMark;
  in?: string;
}

export const block: Block = {
  name: "chart-item",
  rank: 141,
  attach: { how: "place", only: "chart" },
  words: {},
  // 量の図の決まり (書けない行と線を断る、項目が要る) を持つ
  always: true,
  // 量の図の `item` の行は項目の宣言として読み、線の行は断る
  lines: [{ heads: ["item"] }, { edges: "any" }],
};
