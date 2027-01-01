/**
 * 2つの軸で置く図の見本と棚 (#3622)。
 *
 * 見本は 5 枚 (`task-priority`、`risk-matrix`、`feature-scores`、`token-listing`、`chain-choice`) で、どれも日本語と英語の記法を持ち、英語版は日本語版と同じ形 (部品の数、段の数、段ごとの出来事の数) で、どちらも崩れを出さない。
 * 題材は一般 (`task-priority`、`risk-matrix`、点数で点を打つ見た目の `feature-scores`) と Web3 (`token-listing`、`chain-choice`) を持つ。題材の分野は記法から読めないので、この file の表が持つ。表は #3622 と #3637 の「決まっていること」の写し。
 * 編集画面の棚は、見本の束と記法の早見の頭の行から 2つの軸で置く図を書き始められる。
 */
import { existsSync } from "node:fs";
import { join } from "node:path";

import { checkLayoutText, parseNotation } from "@cardenelabs/dragon";
import { beforeAll, describe, expect, it } from "vitest";

import { samplesOf } from "../catalog/catalog";
import { sampleGroups } from "../editor/shelf-first";
import { shelfSections } from "../docs/guide-rows";
import {
  EXAMPLE_KEYS,
  type ExampleKey,
  exampleInfo,
  exampleText,
  LATER_EXAMPLES,
} from "../examples";
import { type Lang, whenText } from "../text";
import { root } from "./playground-support";
import { atLoad } from "../../../../packages/dragon/test/at-load";
import { whenReady } from "../site/later";

type Field = "general" | "web3";

/** 2つの軸で置く図の見本。名前と題材の分野 */
const MATRIX: Readonly<Record<string, { field: Field }>> = {
  "task-priority": { field: "general" },
  "risk-matrix": { field: "general" },
  "feature-scores": { field: "general" },
  "token-listing": { field: "web3" },
  "chain-choice": { field: "web3" },
};

const LANGS: readonly Lang[] = ["ja", "en"];
const EXAMPLES_DIR = join(root, "packages/dragon/examples");
const registered = (key: string): boolean => (EXAMPLE_KEYS as readonly string[]).includes(key);

/** 見本の記法。一覧に無い間は空の字 */
function textOf(key: string, lang: Lang): string {
  if (!registered(key)) return "";
  return exampleText(key as ExampleKey, lang) ?? "";
}

/** 図の形。部品の種類ごとの数、段の数、段ごとの出来事の種類ごとの数 */
function shapeOf(text: string): unknown {
  const read = parseNotation(text);
  if (!read.ok) return { unreadable: read.errors };
  const d = read.diagram;
  const count = (types: readonly string[]): Record<string, number> => {
    const counts: Record<string, number> = {};
    for (const type of types) counts[type] = (counts[type] ?? 0) + 1;
    return counts;
  };
  const matrix = (d as unknown as { matrix?: { axes: unknown[]; items: unknown[] } }).matrix;
  return {
    kind: d.kind,
    ...(matrix ? { axes: matrix.axes.length, items: matrix.items.length } : {}),
    blocks: Object.fromEntries(Object.entries(d.blocks as Record<string, unknown>).map(([name, list]) => [name, Array.isArray(list) ? list.length : Object.keys(list as object).length])),
    steps: d.steps.map((step) => count(step.events.map((event) => event.type))),
  };
}

/** 区画の数。2つの軸で置く図の区画は box の行 */
function areasOf(text: string): number {
  const read = parseNotation(text);
  return read.ok ? ((read.diagram.blocks as { box?: unknown[] }).box ?? []).length : -1;
}

// 後から読む塊は file を読み込む段で待つ。前処理で 25 ミリ秒ずつ見て待つと、混んだ機械で 1 件 10 秒の上限を超えた (#3759)
const EXAMPLES_READY = await atLoad("見本帳の後から読む見本の塊を待つ", () =>
  Promise.all([whenReady(LATER_EXAMPLES), whenText("en")]),
);

beforeAll(() => {
  EXAMPLES_READY.get();
});

describe("2つの軸で置く図の見本 (#3622)", () => {
  it("matrix-has-five-examples-in-both-langs", () => {
    for (const key of Object.keys(MATRIX)) {
      for (const file of [`${key}.dragon`, `${key}.en.dragon`]) {
        expect(existsSync(join(EXAMPLES_DIR, file)), `packages/dragon/examples/${file} が無い`).toBe(true);
      }
      expect(registered(key), `${key} が見本の一覧 (EXAMPLE_KEYS) に無い`).toBe(true);
      const ja = textOf(key, "ja");
      const en = textOf(key, "en");
      expect(ja, `${key} の日本語の記法が届かない`).not.toBe("");
      expect(en, `${key} の英語の記法が届かない`).not.toBe("");
      expect(shapeOf(en), `${key} の英語版の形が日本語版と違う`).toEqual(shapeOf(ja));
      expect(exampleInfo(key as ExampleKey, "ja")?.kind, `${key} の図の種類`).toBe("matrix");
      expect(areasOf(ja), `${key} の区画の数`).toBe(4);
    }
    // カタログの 2つの軸で置く図の頁に 5 枚とも載る
    const listed: readonly string[] = samplesOf("matrix");
    expect(listed, "カタログの 2つの軸で置く図の頁に載る見本").toEqual(Object.keys(MATRIX));
  });

  it("matrix-examples-cover-general-and-web3", () => {
    const listed = Object.entries(MATRIX).filter(([key]) => registered(key) && exampleInfo(key as ExampleKey, "ja")?.kind === "matrix");
    expect(listed.map(([key]) => key), "見本の一覧に載った 2つの軸で置く図の見本").toEqual(Object.keys(MATRIX));
    const general = listed.filter(([, info]) => info.field === "general").map(([key]) => key);
    const web3 = listed.filter(([, info]) => info.field === "web3").map(([key]) => key);
    expect(general, "一般の題の見本").toEqual(["task-priority", "risk-matrix", "feature-scores"]);
    expect(web3, "Web3 の題の見本").toEqual(["token-listing", "chain-choice"]);
  });

  it("matrix-examples-have-no-breaks", () => {
    for (const key of Object.keys(MATRIX)) {
      for (const lang of LANGS) {
        const text = textOf(key, lang);
        expect(text, `${key} ${lang} の記法が届かない`).not.toBe("");
        if (text === "") continue;
        const breaks = checkLayoutText(text, { lang });
        expect(
          breaks.map((b) => JSON.stringify(b)),
          `${key} ${lang} の崩れ`,
        ).toEqual([]);
      }
    }
  });
});

describe("2つの軸で置く図の棚 (#3622)", () => {
  it("matrix-shelf-template-reads", () => {
    for (const lang of LANGS) {
      // 開いている図の種類が棚の先頭に来て、見本に使う行を説明する。
      const section = shelfSections("matrix", lang)[0];
      expect(section?.id).toBe("matrix");
      const lines = section?.rows.map((row) => row.code) ?? [];
      expect(
        lines.some((line) => line.startsWith("axis ")),
        `棚の記法の早見 (${lang}) にaxisの行が無い`,
      ).toBe(true);
      // 見本の束に 2つの軸で置く図の束が在り、どの雛形も誤り無く 2つの軸で置く図として読める
      const group = sampleGroups(lang, true).find((g) => g.kind === ("matrix" as typeof g.kind));
      expect(group, `棚の見本の束 (${lang}) に 2つの軸で置く図の束が無い`).toBeDefined();
      expect(group?.samples.map((s) => s.key), `棚の 2つの軸で置く図の束 (${lang}) の見本`).toEqual(Object.keys(MATRIX));
      for (const sample of group?.samples ?? []) {
        const read = parseNotation(textOf(sample.key, lang), { lang });
        expect(read.ok, `棚の雛形 ${sample.key} (${lang}) が読めない: ${read.ok ? "" : JSON.stringify(read.errors)}`).toBe(true);
        expect(read.ok ? read.diagram.kind : "", `棚の雛形 ${sample.key} (${lang}) の図の種類`).toBe("matrix");
      }
    }
  });
});
