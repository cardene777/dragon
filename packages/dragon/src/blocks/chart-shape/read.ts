/**
 * 量の図の見た目のブロックの読み方 (#3560)。読む処理と書き戻す処理と日英の誤りの文を、入口に置く定義 (`block.ts`) と分けて持つ。
 * 軽い入口は、後から読む図の種類の個別ブロックの読み方を、書いた図が使う時に読む。
 *
 * 図の種類の行の `[shape: <見た目>]` は読む処理 (`parser.ts`) が読んで読んでいる記法の状態に置き、
 * 最初の段を始める時か記法の終わりに、書いてあるかと `donut` か `bar` か `funnel` か `dots` か `line` かを確かめる。書き戻しは図の種類の行を書く所 (`printer.ts`) が持つ。
 * 漏斗の見た目の値が段を進むほど減るかと、折れ線の見た目 (#3802) の段の数と値を書かない項目は、値の行を読む所 (`blocks/chart-set/read.ts`) が確かめる。
 * 点で数える見た目 (#3635) の 1 点の件数 `[unit: <数>]` は、点で数える見た目の図だけに書け、0 より大きい数かをここで確かめる。
 * 点の数が上限を超える段が無いかは、全ての段の値を読んだ値の行を読む所が確かめる。
 * 2つの軸で置く図だけの見た目 `scatter` (#3637) を書いた量の図は、書ける図の種類を言って止める
 */
import { fail, isOneOf, list } from "../../read-kit";
import { type BlockReading, none } from "../block";
import { CHART_SHAPES } from "../definition-values";
import { appearanceValue } from "../box/appearance-read";
import { FILL_PATTERNS, PATTERN_CHART_SHAPES } from "../chart-item/block";
import { type ChartLook, SHAPE_WORDS } from "./block";
import { isUnit } from "../../dot-count";
import { DOTS_TEXT } from "./dots";

export interface ChartShapeMessages {
  /** 量の図の図の種類の行に `[shape: ]` が無い */
  chartNeedsShape: string;
  /** `shape` に `donut` と `bar` と `funnel` と `dots` と `line` のほかの値を書いた */
  chartBadShape: (shapes: readonly string[]) => string;
  /** 2つの軸で置く図だけの見た目 `scatter` (#3637) を量の図に書いた */
  chartScatter: (shapes: readonly string[]) => string;
  /** 点で数える見た目でない量の図に `unit` を書いた (#3635) */
  chartUnitNeedsDots: string;
  /** `unit` の値が 0 より大きい数でない (#3635) */
  chartUnitAmount: (value: string) => string;
  /** 1つの見た目だけの属性を、ほかの見た目の量の図に書いた */
  chartWordNeeds: (key: string, shape: string) => string;
  chartPatternScope: string;
  chartItemIconScope: string;
}

export const reading: BlockReading<ChartShapeMessages> = {
  settle: (state, head) => {
    const { shape, unit, pattern, look = {} } = state.figure.chart;
    if (shape === undefined) throw fail(head, 0, state.m.chartNeedsShape);
    // 点数で点を打つ見た目は量の図の見た目と取り違えやすいので、書ける図の種類を言って止める
    if (shape.value === "scatter") throw fail(head, shape.at, state.m.chartScatter(CHART_SHAPES));
    if (!isOneOf(CHART_SHAPES, shape.value))
      throw fail(head, shape.at, state.m.chartBadShape(CHART_SHAPES));
    if (unit && shape.value !== "dots" && /^[-+]?\d+(?:\.\d+)?$/u.test(unit.value))
      throw fail(head, unit.at, state.m.chartUnitNeedsDots);
    if (unit && shape.value === "dots" && !isUnit(unit.value))
      throw fail(head, unit.at, state.m.chartUnitAmount(unit.value));
    const label = state.figure.chart.unitLabel;
    if (label && shape.value !== "dots")
      throw fail(head, label.at, state.m.chartWordNeeds("unit-label", "dots"));
    if (pattern) {
      if (!isOneOf(PATTERN_CHART_SHAPES, shape.value))
        throw fail(head, pattern.at, state.m.chartPatternScope);
      appearanceValue(head, pattern.at, "pattern", pattern.value, FILL_PATTERNS, state.lang);
    }
    for (const [owner, words] of Object.entries(SHAPE_WORDS)) {
      for (const [key, choices] of Object.entries(words)) {
        const attr = look[key as keyof ChartLook];
        if (!attr) continue;
        if (shape.value !== owner) throw fail(head, attr.at, state.m.chartWordNeeds(key, owner));
        appearanceValue(head, attr.at, key, attr.value, choices, state.lang);
      }
    }
  },
  read: none("見た目は図の種類の行の設定で、行の先頭の語を持たない"),
  print: none("図の種類の行の shape は、図の種類の行を書く所 (printer.ts) が書く"),
  messages: {
    ja: {
      chartNeedsShape:
        "chart (グラフ) の最初の行に [shape: donut] か [shape: bar] か [shape: column] か [shape: funnel] か [shape: dots] か [shape: line] を書く",
      chartBadShape: (shapes) => `shape には ${list(shapes)} のどれかを書く`,
      chartScatter: (shapes) => `[shape: scatter] は matrix (4象限マトリクス) にだけ書ける。chart (グラフ) の shape には ${list(shapes)} のどれかを書く`,
      chartUnitNeedsDots: DOTS_TEXT.ja.unitNeedsDots,
      chartUnitAmount: DOTS_TEXT.ja.unitAmount,
      chartPatternScope:
        "pattern は [shape: donut]、[shape: bar]、[shape: column]、[shape: line]、[shape: funnel]、[shape: waterfall] のグラフにだけ書ける",
      chartItemIconScope: "icon は [shape: line] と [shape: waterfall] のグラフの項目にだけ書ける",
      chartWordNeeds: (key, shape) => `${key} は [shape: ${shape}] のグラフにだけ書ける`,
    },
    en: {
      chartNeedsShape:
        "Write [shape: donut], [shape: bar], [shape: column], [shape: funnel], [shape: dots] or [shape: line] on the first line of a chart",
      chartBadShape: (shapes) => `Write one of ${list(shapes)} for shape`,
      chartScatter: (shapes) => `[shape: scatter] can be written only in two-axis matrices. Write one of ${list(shapes)} for the shape of a chart`,
      chartUnitNeedsDots: DOTS_TEXT.en.unitNeedsDots,
      chartUnitAmount: DOTS_TEXT.en.unitAmount,
      chartPatternScope:
        "Write pattern only in charts with [shape: donut], [shape: bar], [shape: column], [shape: line], [shape: funnel] or [shape: waterfall]",
      chartItemIconScope:
        "Write item icons only in charts with [shape: line] or [shape: waterfall]",
      chartWordNeeds: (key, shape) => `${key} can be written only in charts with [shape: ${shape}]`,
    },
  },
};
