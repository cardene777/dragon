/**
 * 試す図の描く部品の組 (#3337、#3656)。並べ方と、寄って追う窓が段ごとに見る所と、全体図に描く部品は図の種類の置き場 (`kinds/try/layout.ts`)、
 * 網と待ち行列と機械の列とチップの描き方と、窓を寄せる所は `render/try.ts` が持つ
 */
import { messagesFor } from "../messages";
import type { Parsed } from "../parser";
import { NotationError } from "../read-kit";
import { anchoredCenter, drawTry } from "../render/try";
import type { Diagram, TryItem, TryPart } from "../schema";
import { tryScenesMessage, validateTryScenes } from "../try-scenes";
import { isStageText } from "../stage-heads";
import { parseStage, printStage as printStageLines } from "../stage-read";
import { tokenize } from "../tokenize";
import { DEFAULT_LANG, type NotationLang } from "../words";
import { operationLook, withOperation } from "../blocks/box/operation";
import { stageReader } from "../layout/try/stage-reader";
import { tryReader } from "../layout/try/reader-layout";
import { drawnLayout } from "../blocks/box/picture";
import type { KindParts } from "./kind-parts";
import { layoutTry, type TryLayout, tryFocusParts, tryOverview } from "./try/layout";

/** 場面ごとのやり取りと答えを、記法の読み取りと同じ決まりと文で確かめる */
function validateTry(diagram: Diagram, lang: NotationLang): string[] {
  if (diagram.try?.shape !== "scenes") return [];
  const blocks = diagram.blocks;
  if (!blocks || typeof blocks !== "object") return [];
  const parts = Array.isArray(blocks.part) ? blocks.part.filter((part): part is TryPart => typeof part === "object" && part !== null && "type" in part) : [];
  const items = Array.isArray(blocks.item) ? blocks.item.filter((item): item is TryItem => typeof item === "object" && item !== null && "values" in item) : [];
  const fault = validateTryScenes(parts, items);
  return fault ? [tryScenesMessage(fault, messagesFor(lang))] : [];
}

/**
 * 試す図の舞台 (#3593) の記法を読む。舞台はブロックの登録を通さずに読む。
 * 見分ける処理と読む処理は試す図の塊に置き、script の1行の入口が最初に読む量に入れない。軽い入口は試す図の種類を読んだ時に一緒に読む
 */
function readStage(text: string, lang: NotationLang = DEFAULT_LANG): Parsed {
  try {
    return { ok: true, diagram: parseStage(tokenize(text), lang) };
  } catch (error) {
    if (!(error instanceof NotationError)) throw error;
    return { ok: false, errors: [{ line: error.line, column: error.column, message: error.message }] };
  }
}

/** 舞台の図を記法へ書き戻す。舞台を持たない試す図は `undefined` を返し、共通の書き戻しに任せる */
function printStage(diagram: Diagram): string | undefined {
  const stage = diagram.blocks?.stage;
  return stage === undefined ? undefined : printStageLines(diagram.title, stage);
}

export const parts: KindParts<TryLayout> = {
  validate: validateTry,
  notation: { matches: isStageText, read: readStage, print: printStage },
  layout: (diagram, lang, options) => {
    const base = layoutTry(
      diagram,
      lang,
      options.width === undefined ? {} : { width: options.width },
    );
    const reader =
      base.stage && operationLook(false)
        ? stageReader(diagram, base, lang)
        : operationLook(Boolean(diagram.operationShape || diagram.try?.shape || base.stage))
          ? tryReader(diagram, base, lang)
          : undefined;
    return reader ? withOperation(base, reader) : base;
  },
  draw: (layout, diagram, ctx) =>
    layout.presentation
      ? drawnLayout(layout.presentation, diagram, ctx)
      : drawTry(layout, diagram, ctx.t, ctx),
  // その段の出来事が触る部品を、出来事が着く所から順に見る
  focus: tryFocusParts,
  // 出来事が着く所 (送った先の待ち行列、作ったブロック、書き換えたブロック) を窓から外さずに寄せる
  aim: (_layout, _timeline, _step, rects, vw, vh) => anchoredCenter(rects, vw, vh),
  // 待ち行列の枠を地に、網の節と出ているブロックを札に描く
  overview: tryOverview,
};

/** 試す図の再生の部品の操作 (#3337)。再生の部品は試す図を描けた後に、登録簿から引いて置く */
export { mountTryControls, type TryControls } from "../try-player";

/** 場面を選ぶ見た目の選べる図 (#3873) の再生の部品。再生の部品は場面の図を描けた後に、登録簿から引いて置く */
export { mountTryScenes } from "../try-scenes-player";
