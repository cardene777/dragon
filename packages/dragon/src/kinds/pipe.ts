/** 配管の図の描く部品の組 (#3389、#3656)。並べ方と畳み方は図の種類の置き場 (`kinds/pipe/layout.ts`)、描き方は `render/pipe.ts` が持つ */
import { drawPipe } from "../render/pipe";
import { operationLook, withOperation } from "../blocks/box/operation";
import { pipeReader } from "../layout/pipe/reader-layout";
import { drawnLayout } from "../blocks/box/picture";
import type { KindParts } from "./kind-parts";
import { foldPipe, layoutPipe, type PipeLayout } from "./pipe/layout";

export const parts: KindParts<PipeLayout> = {
  // `[fold]` の呼び出しの内側の段を、開くと頼まれていなければ 1 つの段にまとめてから並べる
  fold: (model, options, lang) =>
    operationLook(Boolean(model.operationShape))
      ? model
      : foldPipe(model, options.open ?? [], lang, options.words?.pipe),
  // 幅に関わらず横に長いまま並べ、再生の部品が枠の中を横に送る (#3398)
  layout: (diagram, lang, options) => {
    const base = layoutPipe(diagram, {
      lang,
      ...(options.words?.pipe === undefined ? {} : { words: options.words.pipe }),
      ...(options.width === undefined ? {} : { width: options.width }),
      // 書き出した頁と見本帳が収めた並べ方 (#3748)
      ...(options.layouts === undefined ? {} : { stored: options.layouts }),
    });
    const reader = operationLook(Boolean(diagram.operationShape))
      ? pipeReader(diagram, lang)
      : undefined;
    return reader ? withOperation(base, reader) : base;
  },
  // 段ごとに図の全てを 1 枚の絵に描くので、描き方が全ての層を持つ
  draw: (layout, diagram, ctx) =>
    layout.presentation
      ? drawnLayout(layout.presentation, diagram, ctx)
      : drawPipe(layout, ctx.t, ctx),
  // その段に関わる関係者の列を見る
  focus: (layout, _diagram, step) => layout.focus.filter((f) => f.step === step),
};

/**
 * 配管の図の再生の部品の、図の下の段の矢印と呼び出しの結果 (#3418、#3450) と、拡大と縮小と引いて送る動きの受け手 (#3720)。
 * 拡大していない図を置く幅と読める大きさで始める度合い (#3721) も同じく持つ。
 * 再生の部品は配管の図を描けた後に、登録簿から引いて置く。最初に読む量に入れないため、この塊に置く
 */
export {
  bindPipeZoom,
  mountPipeCalls,
  type PipeCalls,
  pipeBaseWidth,
  pipeReadableZoom,
  type PipeZoomCalls,
} from "../pipe-player";
