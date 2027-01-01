/**
 * 物の集まりの図 (`stock`、#4178) の描く部品の組。記法を読む処理と書き戻す処理と原本の形との行き来と形の検査は `stock/read.ts`、
 * 並べ方は `kinds/stock/layout.ts`、描き方は `render/stock.ts` が持つ。
 * 図は線で結ぶ箱を持たず、運ぶ物を走らせないので、共通の箱の札と線と運ぶ物を描かない。
 * 並べ方は共通の区画と箱を持たないので、寄って追う形の全体図に描く部品 (入れ物と区画と表と受け皿と最後の段のカード) をここで挙げる
 */
import type { Rect } from "../layout/scene";
import { drawStock } from "../render/stock";
import {
  isStockNotation,
  printStock,
  readStock,
  stockDiagram,
  stockErrors,
  stockModel,
} from "../stock/read";
import { drawnLayout } from "../blocks/box/picture";
import type { KindParts, OverviewShape } from "./kind-parts";
import { layoutStock, type StockLayout } from "./stock/layout";

/** 段 `step` で動く物。段の中で作ったか使った物と、段で出した札 */
function moving(layout: StockLayout, step: number): Rect[] {
  const found: (Rect | undefined)[] = [
    ...layout.items.filter((seat) => seat.step === step && seat.event !== undefined),
    ...layout.tags.filter((tag) => tag.step === step && tag.at !== undefined),
    ...layout.lines.filter((line) => line.step === step && line.event !== undefined).map((line) => layout.events.find((e) => e.id === (line.to ?? line.from))),
    ...layout.lit.filter((l) => l.step === step).map((l) => layout.events.find((e) => e.id === l.event)),
  ];
  return found.filter((r): r is Rect => r !== undefined).map(({ x, y, w, h }) => ({ x, y, w, h }));
}

/** 全体図に描く部品。入れ物と区画と表と受け皿を地に、最後の段のカードを札に描く */
function overview(layout: StockLayout): OverviewShape[] {
  const last = Math.max(0, ...layout.items.map((seat) => seat.step));
  const bands: Rect[] = [
    layout.container,
    layout.zones?.unused,
    layout.zones?.used,
    layout.table,
    layout.tray,
  ].filter((r): r is NonNullable<typeof r> => r !== undefined);
  return [
    ...bands.map((rect): OverviewShape => ({ rect, band: true, color: "green" })),
    ...layout.events.map((rect): OverviewShape => ({ rect, band: true, color: "amber" })),
    ...layout.items
      .filter((seat) => seat.step === last)
      .map((seat): OverviewShape => ({ rect: seat, band: false, color: "slate" })),
    ...layout.lines
      .filter((line) => line.step === last)
      .map((line): OverviewShape => ({ line: line.points, color: "green" })),
  ];
}

export const parts: KindParts<StockLayout> = {
  model: { from: stockDiagram, to: stockModel },
  validate: stockErrors,
  notation: { matches: isStockNotation, print: printStock, read: readStock },
  layout: layoutStock,
  // 運ぶ物を走らせないので、運ぶ物の時刻を時刻の表にも残さない (#3918 と同じ)
  times: (_diagram, timeline) => ({ ...timeline, carriers: [] }),
  draw: (layout, diagram, ctx) =>
    layout.presentation
      ? drawnLayout(layout.presentation, diagram, ctx)
      : { ...drawStock(layout, ctx), edge: () => undefined },
  focus: (layout, _diagram, step) => moving(layout, step),
  overview,
  ownBoxes: true,
};

// 登録簿の型にこの種類の行を足す。登録簿はこの file を読まない (#3763)
declare module "./registry" {
  interface LaterKinds {
    stock: typeof import("./stock");
  }
}
