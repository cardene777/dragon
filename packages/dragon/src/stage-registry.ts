/**
 * 試す図の舞台 (#3593) の記法を読む処理と書き戻す処理の登録。
 * 全部入りの入口は読み込みの時に登録し (`kinds/all.ts`)、軽い入口は舞台の記法か舞台を持つ原本を渡された時に読んで登録する (`light.ts`)。
 * 読む処理は日英の誤りの文と検査の場面 (#3597) の行の読み方を持ち、最初に読む script に入れると上限 (`test/script-entry.test.ts`) を超えたため、登録を通して分ける
 */
import type { Diagram } from "./schema";
import type { StageSpec } from "./stage";
import type { SourceLine } from "./tokenize";
import type { NotationLang } from "./words";

/** 舞台の記法を読む処理と書き戻す処理の組 */
export interface StageReader {
  parseStage(lines: readonly SourceLine[], lang: NotationLang): Diagram;
  printStage(title: string, stage: StageSpec): string;
}

let reader: StageReader | undefined;

/** 舞台を読む処理を登録する */
export function registerStageReader(given: StageReader): void {
  reader = given;
}

/** 登録した、舞台を読む処理。まだ読んでいなければ `undefined` */
export const stageReader = (): StageReader | undefined => reader;
