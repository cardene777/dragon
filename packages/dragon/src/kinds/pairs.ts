/**
 * 部品の対応の図 (`pairs`、#4178) の描く部品の組。記法を読む処理と書き戻す処理と原本の形との行き来と形の検査は `pairs/read.ts`、
 * 並べ方は `kinds/pairs/layout.ts`、描き方は `render/pairs.ts` が持つ。
 * 図は線で結ぶ箱を持たず、運ぶ物を走らせないので、共通の箱の札と線と運ぶ物を描かない。
 * 並べ方は共通の区画と箱を持たないので、寄って追う形の全体図に描く部品 (列と部品と対の線と違う所の帯) をここで挙げる
 */
import type { Rect } from "../layout/scene";
import {
  isPairsNotation,
  pairsDiagram,
  pairsErrors,
  pairsModel,
  printPairs,
  readPairs,
} from "../pairs/read";
import { drawPairs } from "../render/pairs";
import { layoutPairs, type PairsLayout } from "./pairs/layout";
import { readerParts } from "../look/design";
import { drawnLayout, type PartLayout } from "../blocks/box/picture";
import { readerPairs } from "../layout/pairs/reader-layout";
import type { KindParts, OverviewShape } from "./kind-parts";

/** 段 `step` で動く物。段で結んだ対の 2 つの部品と中身の札、段で出した例の札の組と違う所の帯 */
function moving(layout: PairsLayout, step: number): Rect[] {
  const joins = layout.pairs.filter((join) => join.step === step);
  const parts = layout.parts.filter((part) =>
    joins.some((join) => join.left === part.id || join.right === part.id),
  );
  const examples = layout.examples.filter((ex) => ex.step === step).map((ex) => ex.box);
  const differs = layout.differs.filter((d) => d.step === step);
  return [...parts, ...joins.map((join) => join.label), ...examples, ...differs].map(
    ({ x, y, w, h }) => ({ x, y, w, h }),
  );
}

/** 全体図に描く部品。列を地に、部品を札に、対の線を線に描く */
function overview(layout: PairsLayout): OverviewShape[] {
  return [
    ...layout.sides.map((rect, i): OverviewShape => ({
      rect,
      band: true,
      color: i === 0 ? "green" : "violet",
    })),
    ...layout.parts.map((rect): OverviewShape => ({ rect, band: false, color: "slate" })),
    ...layout.pairs.map((join): OverviewShape => ({ line: join.points, color: "amber" })),
    ...layout.differs.map((rect): OverviewShape => ({ rect, band: true, color: "amber" })),
  ];
}

export const parts: KindParts<PairsLayout & { reading?: PartLayout }> = {
  readerStillLayout: true,
  model: { from: pairsDiagram, to: pairsModel },
  validate: pairsErrors,
  notation: { matches: isPairsNotation, print: printPairs, read: readPairs },
  layout: (diagram, lang, options) => {
    const base = layoutPairs(diagram, lang, options);
    const reading =
      readerParts() &&
      (options.figure ||
        !diagram.steps.some((step) => step.events.some((event) => event.type === "pairs-example")))
        ? readerPairs(diagram)
        : undefined;
    return reading
      ? {
          ...base,
          width: reading.width,
          height: reading.height,
          artworkTop: reading.artworkTop,
          reading,
        }
      : base;
  },
  // 運ぶ物を走らせないので、運ぶ物の時刻を時刻の表にも残さない (#3918 と同じ)
  times: (_diagram, timeline) => ({ ...timeline, carriers: [] }),
  draw: (layout, diagram, ctx) => ({
    ...(layout.reading ? drawnLayout(layout.reading, diagram, ctx) : drawPairs(layout, ctx)),
    edge: () => undefined,
  }),
  focus: (layout, _diagram, step) => moving(layout, step),
  overview,
  ownBoxes: true,
};

// 登録簿の型にこの種類の行を足す。登録簿はこの file を読まない (#3763)
declare module "./registry" {
  interface LaterKinds {
    pairs: typeof import("./pairs");
  }
}
