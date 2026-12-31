/**
 * 2つの軸で置く図の描く部品の組 (#3622、#3656)。並べ方は図の種類の置き場 (`kinds/matrix/layout.ts`)、区画の描き方は `render/matrix.ts`、
 * 軸の描き方は軸のブロックの置き場、課題の札と置く前の一覧の描き方は課題のブロックの置き場、点数で点を打つ見た目 (#3637) の描き方は `render/matrix-scatter.ts` が持つ
 */
import { drawMatrix } from "../render/matrix";
import { drawnLayout, type PartLayout } from "../blocks/box/picture";
import { readerParts } from "../look/design";
import { readerMatrix } from "../layout/matrix/reader-layout";
import { layoutMatrix, type MatrixLayout } from "./matrix/layout";
import { placementsOf } from "../layout/matrix/placements";
import type { KindParts } from "./kind-parts";

export const parts: KindParts<MatrixLayout | PartLayout> = {
  layout: (diagram, lang, options) =>
    readerParts() ? readerMatrix(diagram, lang) : layoutMatrix(diagram, lang, options),
  draw: (layout, diagram, ctx) =>
    "picture" in layout ? drawnLayout(layout, diagram, ctx) : drawMatrix(layout, ctx),
  // その段で課題を受けた区画を見る。区画を書かない line の課題は点数から決まる区画にする
  focus: (layout, diagram, step) => {
    if ("picture" in layout) return [];
    const places = placementsOf(diagram).filter((p) => p.step === step);
    return layout.areas.filter((area) => places.some((p) => p.area === area.id));
  },
  overview: (layout) =>
    ("picture" in layout ? [] : layout.areas).map((area) => ({
      rect: area,
      band: false,
      color: area.color,
    })),
};

// 登録簿の型にこの種類の行を足す。登録簿はこの file を読まない (#3763)
declare module "./registry" {
  interface LaterKinds {
    matrix: typeof import("./matrix");
  }
}
