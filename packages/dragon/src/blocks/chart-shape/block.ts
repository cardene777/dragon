/**
 * 量の図の見た目のブロック (#3560)。
 *
 * 量の図の部品 (`only: chart`)。図の種類の行の `[shape: donut]` か `[shape: bar]` か `[shape: funnel]` か `[shape: dots]` か `[shape: line]` で見た目を選ぶ。必ず書き、段ごとに替えない。
 * `donut` は項目ごとの割合をドーナツの弧の角度で、`bar` と `column` は項目ごとの量を横棒の長さと縦棒の高さで描く。
 * `funnel` (#3621) は項目を段ごとに減る漏斗の段として、上から左揃えの横棒で描き、前の項目との差を薄い棒で残して去った数と割合を書く。
 * `dots` (#3635) は件数を 1 点の件数で割った数の点で数え、全体の箱から項目の点の行へ点を寄せる。1 点の件数は図の種類の行の `[unit: <数>]` で書け、
 * 集合の重なりの図 (`venn`) も同じ見た目を図の種類の行の `[shape: dots]` で選べる。点の数の決まりは `dots.ts` が持つ。
 * `line` (#3802) は項目を 1 本の線にし、段の 1 つを時間の軸の点の 1 つにして、時間につれた量の変わりを折れ線で描く。値の決まりは `line.ts` が持つ。
 * `shape` は箱と範囲の行で形を選ぶ鍵と同じ綴りで、図の種類の行に書けるのは量の図と列の図と集合の重なりの図だけ。ほかの種類の図の行に書いた `shape` は読む処理 (`parser.ts`) が断る。
 * 原本の JSON では根の種類の欄 `chart` の `shape` と `unit` に持つ。集合の重なりの図は根の `venn` の欄に持つ。
 */
import type { Block } from "../block";

/**
 * 量の図の見た目。`donut` は割合をドーナツで、`bar` は量を横棒で、`funnel` は段ごとに減る量を漏斗の横棒で、`dots` は件数を点の数で、
 * `line` は時間につれた量の変わりを折れ線で描く
 */
export const CHART_SHAPES = [
  "donut",
  "bar",
  "column",
  "funnel",
  "dots",
  "line",
  "waterfall",
] as const;

export type ChartShape = (typeof CHART_SHAPES)[number];

/** 折れ線の図の、線の形、名前の出し方、地、左の目盛り。書かない欄は図に合わせて選ぶ */
export const LINE_CURVES = ["smooth", "straight", "steps"] as const;
export const LINE_TAGS = ["box", "icon", "legend"] as const;
export const LINE_BACKS = ["strips", "sheet"] as const;
export const LINE_AXES = ["on", "off", "zero"] as const;
export const LINE_WORDS = {
  curve: LINE_CURVES,
  tag: LINE_TAGS,
  back: LINE_BACKS,
  axis: LINE_AXES,
} as const;
export type LineLook = { [K in keyof typeof LINE_WORDS]?: (typeof LINE_WORDS)[K][number] };

export const FUNNEL_ALIGNS = ["center", "left"] as const;

/** 見た目ごとに図の種類の行に書ける語と値 */
export const DOT_MARKS = ["circle", "person"] as const;
export const WATERFALL_FORMS = ["rows", "line", "arrows"] as const;
export const SHAPE_WORDS = {
  line: LINE_WORDS,
  funnel: { align: FUNNEL_ALIGNS },
  dots: { mark: DOT_MARKS },
  waterfall: { form: WATERFALL_FORMS },
} as const;
export type ChartLook = LineLook & {
  align?: (typeof FUNNEL_ALIGNS)[number];
  mark?: (typeof DOT_MARKS)[number];
  form?: (typeof WATERFALL_FORMS)[number];
};

/** 集合の重なりの図 (#3635) が図の種類の行で選べる見た目。書かなければ円を重ねて描く */
export const VENN_SHAPES = ["dots"] as const;

export type VennShape = (typeof VENN_SHAPES)[number];

export const block: Block = {
  name: "chart-shape",
  rank: 140,
  attach: { how: "attach-to-figure", only: "chart" },
  words: {
    attrs: {
      diagram: [
        "shape",
        "unit",
        "unit-label",
        "pattern",
        ...Object.values(SHAPE_WORDS).flatMap(Object.keys),
      ],
    },
  },
  // 量の図は見た目を必ず書く決まりを持つ
  always: true,
};
