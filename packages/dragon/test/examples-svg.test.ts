/**
 * 作り直す前と同じ図を描く (#3345)。
 *
 * `scripts/snapshot-examples.mjs` が承認済みの配布物から取った指紋と、現在の描画を突き合わせる。
 * 記録は `fix-40` の配布物から、値の無い属性と部品の識別子を正しい XML 表記に揃えて取った。
 */
import { readFileSync } from "node:fs";
import * as dragon from "./all-kinds";
import { describe, expect, it } from "vitest";
import { fingerprints, OUT } from "../scripts/snapshot-examples.mjs";

const before = JSON.parse(readFileSync(OUT, "utf8")) as Record<string, string>;
const now = fingerprints(dragon);

/** 鍵の末尾が `kinds` の物だけを比べ、食い違った鍵を返す */
function changed(kinds: string[]): string[] {
  const keys = new Set([...Object.keys(before), ...Object.keys(now)]);
  return [...keys].filter((key) => kinds.includes(key.split("|").at(-1) ?? "") && before[key] !== now[key]).sort();
}

describe("作り直す前と同じ図 (#3345)", () => {
  it("examples-svg-unchanged", () => {
    // 見本、検査の記法、見本帳の部品の図を3通りの描き方で描き、SVG と置き場所と時刻が作り直す前と同じ
    expect(Object.keys(before).length, "作り直す前の指紋が少なすぎる").toBeGreaterThan(2000);
    expect(changed(["svg", "layout", "timeline"]), "作り直す前と描いた結果が違う見本").toEqual([]);
  });

  it("parsed-json-key-order-unchanged", () => {
    // 図の id は描く処理の形の字の並びから作るので、記法を読んで組み直した描く処理の形の鍵の順も変えない (#3346)
    expect(changed(["json"]), "読んだ原本の JSON の字の並びが作り直す前と違う記法").toEqual([]);
  });
});
