/**
 * 量の図の描く部品の組 (#3560、#3656)。並べ方は図の種類の置き場 (`kinds/chart/layout.ts`)、輪と弧と棒と漏斗の段と字の描き方は `render/chart.ts` が持つ。
 * 漏斗の見た目 (#3621) は、去った数と最後の段の行の名前を記法の言葉で書くので、並べ方に記法の言葉を渡す。
 * 折れ線の見た目 (#3802) は、止めて置く図で図の上の行に図の題を出すので、並べ方に止めて置く図かを渡す
 */
import { drawnLayout, type PartLayout } from "../blocks/box/picture";
import type { ChartShape } from "../blocks/chart-shape/block";
import { mainItemColor } from "../look/color-role";
import { readerParts } from "../look/design";
import type { DiagramModel } from "../schema";
import type { NotationLang } from "../words";
import { readerBars } from "../layout/chart/reader-bars";
import { readerTrend } from "../layout/chart/reader-trend";
import { readerDonut } from "../layout/chart/reader-donut";
import { readerDots } from "../layout/chart/reader-dots";
import { readerFunnel } from "../layout/chart/reader-funnel";
import { readerWaterfall } from "../layout/chart/reader-waterfall";
import { readerColumns } from "../layout/chart/reader-columns";
import { drawChart } from "../render/chart";
import { type ChartLayout, layoutChart, chartOverview } from "./chart/layout";
import type { KindParts } from "./kind-parts";

const READER_SHAPES: Partial<
  Record<
    ChartShape,
    (diagram: DiagramModel, lang: NotationLang, compactPaper?: number) => PartLayout
  >
> = {
  bar: readerBars,
  column: readerColumns,
  donut: readerDonut,
  funnel: readerFunnel,
  waterfall: readerWaterfall,
  dots: readerDots,
  line: readerTrend,
};

/** 追従表示と従来の見た目では、内訳を一重の輪に並べる */
const lying = (diagram: DiagramModel): DiagramModel => {
  const chart = diagram.chart;
  if (!chart) return diagram;
  if (chart.shape === "column") return { ...diagram, chart: { ...chart, shape: "bar" } };
  const wholes = new Set(chart.items.flatMap((item) => (item.in === undefined ? [] : [item.in])));
  return wholes.size
    ? { ...diagram, chart: { ...chart, items: chart.items.filter((item) => !wholes.has(item.id)) } }
    : diagram;
};

type ReaderChartLayout = PartLayout & { overview: () => ReturnType<typeof chartOverview> };

function withMainColor(diagram: DiagramModel): DiagramModel {
  const color = mainItemColor();
  const chart = diagram.chart;
  if (!color || !chart?.items.some((item) => item.main && !item.color)) return diagram;
  return {
    ...diagram,
    chart: {
      ...chart,
      items: chart.items.map((item) => (item.main && !item.color ? { ...item, color } : item)),
    },
  };
}

export const parts: KindParts<ChartLayout | ReaderChartLayout> = {
  readerStillLayout: true,
  // 凡例を輪の右に置けない幅では輪の下に置き、横棒を枠に入る長さまで縮める
  layout: (input, lang, options) => {
    const diagram = withMainColor(input);
    const legacy = () =>
      layoutChart(lying(diagram), {
        lang,
        ...(options.width === undefined ? {} : { width: options.width }),
        ...(options.figure ? { figure: true } : {}),
      });
    const shape = diagram.chart?.shape;
    const fixed = diagram.view !== "follow";
    const layout =
      readerParts() && fixed && shape
        ? READER_SHAPES[shape]?.(diagram, lang, options.compactPaper)
        : undefined;
    return layout ? { ...layout, overview: () => chartOverview(legacy()) } : legacy();
  },
  draw: (layout, diagram, ctx) =>
    "picture" in layout ? drawnLayout(layout, diagram, ctx) : drawChart(layout, diagram, ctx),
  // 全体図に折れ線と点、漏斗と棒の段、点で数える点を描く (#3849)
  overview: (layout) => ("picture" in layout ? layout.overview() : chartOverview(layout)),
  // 止めて置く図は段を送らないので、最後の段の名前より図の題で何の図かを伝える (#3801)。
  // 折れ線の見た目は段の題が横の軸の名前なので替えず、並べ方が図の上の行に図の題を出す (#3802)
  figure: (model) =>
    model.title && model.chart?.shape !== "line"
      ? { ...model, steps: model.steps.map((step) => ({ ...step, title: model.title })) }
      : model,
};

// 登録簿の型にこの種類の行を足す。登録簿はこの file を読まない (#3763)
declare module "./registry" {
  interface LaterKinds {
    chart: typeof import("./chart");
  }
}
