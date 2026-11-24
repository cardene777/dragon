/**
 * 量の目盛りのブロック (#3880)。
 *
 * 最初の `step` より前の `gauge <名札> as <名前> [on: <箱>, limit: <数>, unit: <単位>, over: <字>]` の行で目盛りを宣言し、
 * 段の中の `set <目盛り>: <総量>` の行でその段の量を書く。値は総量で、書かない段は前の段の値を保ち、前より小さい値を書くと棒が縮む。
 * 目盛りは `on` で指した箱のすぐ下に置き、箱を指さない目盛りは図の上の帯に置く。同じ箱の目盛りは宣言した順に縦に積む。
 * 上限 (`limit`) を書いた目盛りは横の棒と「40 / 100 USDC」の字で描き、書かない目盛りは棒を描かず値と単位だけを出す。
 * 上限を超えた段は、上限の位置の点線から超えた分だけを赤で伸ばし、値の字を赤にして、目盛りのすぐ下に `over` の字か既定の字の赤い札を出す。
 * 値が変わった段は、棒の横に増えた量か減った量の札を出す。
 *
 * 行の頭の語 `set` は中身の帯のブロックが持つ語なので、目盛りの `set` の行はこのブロックが行の形 (`lines`) で先に読み、
 * 目盛りの名札でない `set` の行は中身の帯のブロックに任せる。
 * 置き場を空けるのは図の種類の並べ方なので、並べ方が目盛りの置き場を持つ手順の図と列の図のほかの種類を付け方の `except` に書く。
 * 列の図は帯を並べる見た目と流れの線の見た目に置け、層の見た目と階段の見た目は読む時に断る。
 */
import type { Block } from "../block";

/** 目盛りの宣言。`on` は量を持つ箱、`limit` は上限、`unit` は値の後ろの単位、`over` は上限を超えた段の札の字 */
export interface Gauge {
  id: string;
  name: string;
  on?: string;
  limit?: number;
  unit?: string;
  over?: string;
}

/** 段の中の、目盛り `gauge` の量を総量 `value` にする出来事 */
export interface GaugeSet {
  type: "gauge";
  gauge: string;
  value: number;
}

/** `gauge` の行に書ける属性の鍵 */
export const GAUGE_ATTRS: readonly string[] = ["on", "limit", "unit", "over"];

/** 目盛りを置ける図の種類。並べ方が目盛りの置き場を空ける */
export const GAUGE_KINDS: readonly string[] = ["flow", "lineup"];

/** 列の図のうち、目盛りの置き場を持たない見た目 */
export const GAUGELESS_LINEUP: readonly string[] = ["layers", "stairs"];

export const block: Block = {
  name: "gauge",
  rank: 170,
  attach: { how: "attach-to-box", except: ["architecture", "cycle", "git", "pipe", "sankey", "sequence", "state", "time", "tree"] },
  words: { heads: ["gauge"], attrs: { gauge: GAUGE_ATTRS } },
  // 目盛りの名札を書いた `set` の行は、中身の帯の欄の値でなく目盛りの量として読む
  lines: [{ heads: ["set"] }],
};
