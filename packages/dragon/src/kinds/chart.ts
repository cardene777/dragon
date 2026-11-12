/**
 * 量の図の描く部品の組 (#3560、#3656)。並べ方は図の種類の置き場 (`kinds/chart/layout.ts`)、輪と弧と棒と漏斗の段と字の描き方は `render/chart.ts` が持つ。
 * 漏斗の見た目 (#3621) は、去った数と最後の段の行の名前を記法の言葉で書くので、並べ方に記法の言葉を渡す。
 * 流れの帯の見た目 (#3636) は、携帯の幅で寄って追う窓を図の高さの全部にして横にだけ寄せ、段ごとに前の項目の柱と今の項目の柱へ寄せる。
 * 全体図には最後の段の値の高さの柱と、最後の段の札を描く。ほかの見た目は寄せる所と全体図に足す物を持たない
 */
import { drawChart } from "../render/chart";
import { type ChartLayout, layoutChart, streamFocus } from "./chart/layout";
import type { Rect } from "../layout/scene";
import type { KindParts } from "./parts";

export const parts: KindParts<ChartLayout> = {
  // 凡例を輪の右に置けない幅では輪の下に置き、横棒を枠に入る長さまで縮める
  layout: (diagram, lang, options) => layoutChart(diagram, { lang, ...(options.width === undefined ? {} : { width: options.width }) }),
  draw: drawChart,
  focus: (layout, diagram, step) => (layout.chart.stream ? streamFocus(layout.chart.stream, diagram, step) : []),
  fullHeight: (layout) => layout.chart.stream !== undefined,
  overview: (layout) => {
    const plan = layout.chart;
    const s = plan.stream;
    if (!s) return [];
    const colorOf = (id: string) => plan.items.find((item) => item.id === id)?.color ?? "slate";
    // 柱は最後の段の値の高さに縮め、全体図でも減っていく形が分かるようにする
    const last = plan.values.at(-1) ?? [];
    const column = ({ rect }: { rect: Rect }, i: number): Rect => {
      const h = s.most > 0 ? (rect.h * (last[i] ?? 0)) / s.most : 0;
      return { ...rect, y: rect.y + (rect.h - h) / 2, h };
    };
    return [...s.columns.map((c, i) => ({ rect: column(c, i), band: false, color: colorOf(c.item) })), ...(s.total ? [{ rect: s.total.chip, band: false, color: colorOf(s.total.item) }] : [])];
  },
};
