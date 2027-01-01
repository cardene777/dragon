/**
 * 記法が試す図の舞台 (#3593) かを見分ける処理。
 * 試す図の部品の組 (`kinds/try.ts`) が記法の口で使い、軽い入口 (`light-load.ts`) は試す図の塊を読むかを決める時だけ後から読む。
 * 軽い入口が後から読むので、最初に読む処理と部品を共有しない (共有すると script の1行の入口が最初に読む塊が1つ増える)
 */

/** 部品の行の頭の語。部品の行を持つ試す図は舞台でない */
const PART_HEADS = /^(route|queue|chain|log|ask|side|check|item)(\s|$)/u;
/** 舞台だけが持つ行の頭の語 */
const STAGE_MARKERS = ["group", "box", "answer", "wait", "inspect"] as const;
export const STAGE_HEADS = [...STAGE_MARKERS, "test", "name"] as const;
const stageHead = new RegExp(`^(${STAGE_MARKERS.join("|")})(\\s|$)`, "u");

/** 記法が舞台の図か。空の行と注記の行を除いた最初の行が `try` で始まり、部品の行を持たず、`group`、`box`、`answer`、`wait`、`inspect` のどれかの行を持つ */
export function isStageText(notation: string): boolean {
  const body = notation
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("//"));
  if (body[0]?.split(/\s/u)[0] !== "try") return false;
  const rest = body.slice(1);
  return !rest.some((line) => PART_HEADS.test(line)) && rest.some((line) => stageHead.test(line));
}
