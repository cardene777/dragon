/**
 * `layout-check-overlaps.test.ts` から移した命令と書き出しの確かめ (#3763)。
 * build した `dist` を読み、選ぶ命令が `dist` を書く検査を全ての入口へ結ぶので、種類の検査のfileから外し、`kind-cli.test.ts` が読む
 */
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { atLoad } from "./at-load";
import { runCli } from "./export-support";
import "../src/kind-use/lineup";
import "../src/kind-use/time";

/**
 * 最後の段で、会計の札に印「支払い済み」を押し、同じ段に札の下の一言「付き添いの家族は3番目」が出る列の図。
 * 印は札の右下から札の下へ 6px はみ出して押し、一言は札の下に書くので、印の下の縁が一言の字の上に掛かる
 */
const STAMP_ON_NOTE = `lineup 会計の順番

box 受付 [order: none]
box 会計 [color: green]

item 発熱, 腹痛
item 付き添いの家族 [color: amber]

step 受付に出す
  say 患者が受付に診察券を出す。
  line 受付: 発熱, 腹痛, 付き添いの家族

step 会計で払う
  say 会計の列に並び、払い終える。
  line 会計: 発熱, 腹痛, 付き添いの家族
  stamp 会計: 支払い済み
`;

/**
 * 段2で、目盛り 1 から 14 を囲む範囲の囲み「重なる日」を出す時間軸の図。
 * 囲みの左の縁は目盛り 1 の所に立ち、目盛り 0 から始まる内装の棒の期間の字「1〜12日」を縦に横切る。
 * 針は段1の終わりに目盛り 3、段2の終わりに目盛り 23 に止まり、どの期間の字にも掛からない
 */
const SPAN_CROSSING = `time 店を開く準備

scale 日 1d 31 [from: 1]
task interior as 内装 0-11 [color: violet]
task stock as 仕入れ 12-20 [color: amber]

step 内装を始める
  say 内装の工事を始める。
  now -> 2

step 仕入れを始める
  say 内装と仕入れの日が重なる。
  span 1-14: 重なる日 [color: slate, shape: box]
  now -> 22
`;

/** 段1の終わりに針が目盛り 2 に止まり、内装の棒の期間の字「1〜12日」を縦に横切る時間軸の図。範囲の囲みは持たない */
const NEEDLE_CROSSING = `time 店を開く準備

scale 日 1d 31 [from: 1]
task interior as 内装 0-11 [color: violet]
task stock as 仕入れ 12-20 [color: amber]

step 内装を始める
  say 内装の工事を始める。
  now -> 1

step 仕入れを終える
  say 仕入れを終える。
  now -> 22
`;

// 件の中で子の process を 6 つ起こすと、並べて起こしても混んだ機械で 1 件 10 秒の上限を超えうる (#3816)。
// 6 つの命令を file を読み込む段で並べて起こし、件はその結果を読む
const OVERLAPS_CHECKED = await atLoad(
  "印と範囲の囲みと針が字に重なる図を 2 つの言葉で dragon check --layout で確かめる",
  () => {
    const dir = mkdtempSync(join(tmpdir(), "dragon-overlaps-"));
    const files = {
      stamp: join(dir, "stamp.dragon"),
      span: join(dir, "span.dragon"),
      needle: join(dir, "needle.dragon"),
    };
    writeFileSync(files.stamp, STAMP_ON_NOTE);
    writeFileSync(files.span, SPAN_CROSSING);
    writeFileSync(files.needle, NEEDLE_CROSSING);
    return Promise.all(
      (["ja", "en"] as const).flatMap((lang) =>
        [files.stamp, files.span, files.needle].map((file) =>
          runCli(["check", file, "--layout", "--design", "classic", "--lang", lang]),
        ),
      ),
    );
  },
);

describe("字に重なる印と囲みと針 (#3631)", () => {

  it("layout-check-names-stamp-span-needle", () => {
    const runs = OVERLAPS_CHECKED.get();
    for (const ran of runs) expect(ran.code, ran.stderr).toBe(0);
    const [stampJa, spanJa, needleJa, stampEn, spanEn, needleEn] = runs.map((ran) => ran.stdout);
    expect(stampJa, "日本語の行が印と一言を名指さない").toContain("warning ステップ2: 印「支払い済み」が「付き添いの家族は3番目」に重なる");
    expect(spanJa, "日本語の行が範囲の囲みと期間の字を名指さない").toContain("warning ステップ2: 範囲の囲み「重なる日」が「1〜12日」を横切る");
    expect(needleJa, "日本語の行が針と期間の字を名指さない").toContain("warning ステップ1: 針が「1〜12日」を横切る");
    // 英語の字で描くと一言と期間の字も英語になるので、字は形だけを見る
    expect(stampEn, "英語の行が印と一言を名指さない").toMatch(/warning Step 2: The stamp "支払い済み" covers "[^"]+"/u);
    expect(spanEn, "英語の行が範囲の囲みと期間の字を名指さない").toMatch(/warning Step 2: The span frame "重なる日" crosses "[^"]+"/u);
    expect(needleEn, "英語の行が針と期間の字を名指さない").toMatch(/warning Step 1: The needle crosses "[^"]+"/u);
  });
});
