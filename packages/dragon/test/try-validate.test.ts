/**
 * シミュレーション図の、原本の形だけでは書けない決まりの検査 (#4136)。
 *
 * 記法から読んだ原本を JSON と同じ形へ写し、全部を持つ入口と軽い入口の `validateDiagram` を通す。
 * 軽い入口は原本を渡す前に `loadFor` を待ち、その原本が使うシミュレーション図の部品とブロックの読み方と検査だけを読む。
 */
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Diagram } from "../src/schema";
import * as whole from "./all-kinds";
import { atLoad } from "./at-load";
import { exampleFiles, exampleText } from "./diagram-data";

type Lang = "ja" | "en";
type FieldError = { pointer: string; message: string };
type Checked = { ok: true } | { ok: false; errors: FieldError[] };
type Source = Diagram;

const TRY_FILES = exampleFiles().filter((file) => file.endsWith(".dragon") && /^try\b/mu.test(exampleText(file))).sort();
const SCENE_FILES = ["reply-ways.dragon", "reply-ways.en.dragon"] as const;

const languageOf = (file: string): Lang => (file.endsWith(".en.dragon") ? "en" : "ja");

/** 見本の記法を読み、記法から読んだ印を JSON の往復で外してから `readDiagram` で原本として読む */
function readExample(file: string): Source {
  const lang = languageOf(file);
  const text = exampleText(file);
  const parsed = whole.parseNotation(text, { lang });
  expect(parsed.ok, `${file} の記法を読めない: ${parsed.ok ? "" : JSON.stringify(parsed.errors)}`).toBe(true);
  const raw = JSON.parse(JSON.stringify(parsed.ok ? parsed.diagram : {})) as Source;
  const read = whole.readDiagram(raw, { lang });
  expect(read.ok, `${file} の原本を読めない: ${read.ok ? "" : JSON.stringify(read.errors)}`).toBe(true);
  return JSON.parse(JSON.stringify(read.ok ? read.diagram : raw)) as Source;
}

/** 場面の見本から最初の場面の答えを外し、記法の読み取りが返す誤りの文と一緒に返す */
function withoutFirstAnswer(file: (typeof SCENE_FILES)[number]): { file: string; lang: Lang; source: Source; message: string } {
  const lang = languageOf(file);
  const source = readExample(file);
  const ask = source.blocks.part?.find((part) => part.type === "ask");
  const [, sceneField, fromField, toField] = ask?.fields ?? [];
  const items = source.blocks.item ?? [];
  const answerAt = items.findIndex((item) => "values" in item && sceneField !== undefined && fromField !== undefined && toField !== undefined && item.values[sceneField] !== undefined && item.values[fromField] === undefined && item.values[toField] === undefined);
  expect(answerAt, `${file} に送り手と受け手を持たない場面の答えが無い`).toBeGreaterThanOrEqual(0);
  if (answerAt >= 0) items.splice(answerAt, 1);
  const printed = whole.printNotation(source, { short: false });
  const reread = whole.parseNotation(printed, { lang });
  expect(reread.ok, `${file} から答えを外して書き戻した記法を、記法の読み取りが断らない`).toBe(false);
  const message = reread.ok ? "" : (reread.errors[0]?.message ?? "");
  expect(message, `${file} から答えを外した記法に誤りの文が無い`).not.toBe("");
  return { file, lang, source, message };
}

/** 新しい Node の軽い入口で、原本ごとに `loadFor` を待ってから検査する */
function lightChecks(cases: { file: string; lang: Lang; source: Source }[]): { loadedBefore: boolean; results: { file: string; checked: Checked }[] } {
  const code = [
    'import fs from "node:fs";',
    'const light = await import("@cardenelabs/dragon/light");',
    'const cases = JSON.parse(fs.readFileSync(0, "utf8"));',
    'const loadedBefore = light.kindLoaded("try");',
    "const results = [];",
    "for (const one of cases) {",
    "  await light.loadFor(one.source);",
    "  results.push({ file: one.file, checked: light.validateDiagram(one.source, { lang: one.lang }) });",
    "}",
    "console.log(JSON.stringify({ loadedBefore, results }));",
  ].join("\n");
  const output = execFileSync(process.execPath, ["--input-type=module", "-e", code], {
    cwd: join(process.cwd(), "packages/dragon"),
    encoding: "utf8",
    input: JSON.stringify(cases),
    stdio: ["pipe", "pipe", "pipe"],
  });
  return JSON.parse(output) as { loadedBefore: boolean; results: { file: string; checked: Checked }[] };
}

const REFUSED_SCENES = await atLoad("答えを外した場面を新しい Node の軽い入口で検査する", () => {
  const cases = SCENE_FILES.map(withoutFirstAnswer);
  return { cases, light: lightChecks(cases) };
});

const ANSWERED_SAMPLES = await atLoad("答えを持つ試す図を新しい Node の軽い入口で検査する", () => {
  const cases = TRY_FILES.map((file) => ({
    file,
    lang: languageOf(file),
    source: readExample(file),
  }));
  return { cases, light: lightChecks(cases) };
});

describe("試す図の原本の検査 (#4136)", () => {
  it("try-validate-refuses-scene-without-answer", () => {
    const { cases, light } = REFUSED_SCENES.get();
    expect(light.loadedBefore, "軽い入口が loadFor より前から try の部品を読んでいた").toBe(false);
    for (const one of cases) {
      const entries = [
        { name: "全部を持つ入口", checked: whole.validateDiagram(one.source, { lang: one.lang }) },
        {
          name: "軽い入口",
          checked: light.results.find((result) => result.file === one.file)?.checked ?? {
            ok: true as const,
          },
        },
      ];
      for (const entry of entries) {
        expect(entry.checked.ok, `${entry.name}が、${one.file}から場面の答えを外した原本を通した`).toBe(false);
        if (entry.checked.ok) continue;
        expect(entry.checked.errors.map((error) => error.message), `${entry.name}の${one.file}の誤りが、記法の読み取りと同じ文でない`).toEqual([one.message]);
      }
    }
  });

  it("try-validate-keeps-answered-samples", () => {
    const { cases, light } = ANSWERED_SAMPLES.get();
    const failures: string[] = [];
    for (const one of cases) {
      const results = [
        ["全部を持つ入口", whole.validateDiagram(one.source, { lang: one.lang })],
        [
          "軽い入口",
          light.results.find((result) => result.file === one.file)?.checked ?? {
            ok: false,
            errors: [{ pointer: "", message: "検査結果が無い" }],
          },
        ],
      ] as const;
      for (const [entry, checked] of results)
        if (!checked.ok) failures.push(`${entry} ${one.file}: ${checked.errors.map((error) => error.message).join(" / ")}`);
    }
    expect(failures, `答えを持つ try の見本を断った:\n${failures.join("\n")}`).toEqual([]);
  });
});
