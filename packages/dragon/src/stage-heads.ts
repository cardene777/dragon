/**
 * 記法が試す図の舞台 (#3593) かを見分ける処理。
 * 舞台を読む処理 (`stage-read.ts`) は軽い入口では後から読むので (`light.ts`)、どの入口も初めから持つ見分ける処理だけをここに分けて置く
 */
import { isBlankOrComment, type SourceLine, tokenize } from "./tokenize";

/** 部品の行の頭の語。部品の行を持つ試す図は舞台でない */
const PART_HEADS = /^(route|queue|chain|log|ask|side|check|item)(\s|$)/u;
/** 舞台だけが持つ行の頭の語 */
const STAGE_HEADS = /^(group|box|answer|wait|inspect)(\s|$)/u;

/** 記法が舞台の図か。最初の空でない行が `try` で始まり、部品の行を持たず、`group`、`box`、`answer`、`wait`、`inspect` のどれかの行を持つ */
export function isStageNotation(lines: readonly SourceLine[]): boolean {
  const body = lines.filter((source) => !isBlankOrComment(source));
  if (body[0]?.text.split(/\s/u)[0] !== "try") return false;
  const rest = body.slice(1);
  return !rest.some((source) => PART_HEADS.test(source.text)) && rest.some((source) => STAGE_HEADS.test(source.text));
}

/** 記法の文字列が舞台の図か。軽い入口が、舞台を読む処理を読むかを決める時に使う */
export const isStageText = (notation: string): boolean => isStageNotation(tokenize(notation));
