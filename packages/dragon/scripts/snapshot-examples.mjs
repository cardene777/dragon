#!/usr/bin/env node
/**
 * 見本 (`packages/dragon/examples/`) を描いた結果の指紋を取る (#3345)。
 *
 * 部品をブロックの置き場へ移す作り直しは、描いた SVG を1字も変えずに行う。
 * 作り直す前の dist でこの script を回して `test/fixtures/examples-svg.json` に指紋を残し、
 * `test/examples-svg.test.ts` が同じ関数で今の dist の指紋を取って突き合わせる。
 *
 * SVG そのものを残すと repo が数 MB 重くなるので、sha256 だけを残す。
 * 指紋が食い違った時は、作り直す前の版 (印 `v0.47.0`) の dist で同じ見本を描いて見比べる。
 *
 * 記法の見本 (`.dragon`) は読んだ原本の JSON の字の並びも指紋に取る。図の id はこの字の並びから作るため、
 * 読む処理が出す鍵の順が変わると、SVG より先にここで判る。
 */
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
// 記録した指紋と比べるだけの検査が全部入りの入口を読まないよう、2つの値は別の file に置く (#3977)
import { OUT, VARIANTS } from "./snapshot-variants.mjs";

export { OUT, VARIANTS };

const here = dirname(fileURLToPath(import.meta.url));
export const EXAMPLES = join(here, "../examples");
/** 検査が使う記法の見本。見本より細かい形 (同じ箱へ戻る線、角の番号など) を持つので、指紋の範囲に入れる */
export const FIXTURES = join(here, "../test/fixtures");
/**
 * 見本帳の部品の図の置き場 (ブロックの置き場)。全ての部品を、その部品を描ける全ての図の種類で描くので、作り直しの範囲を最も広く覆う。
 * 部品の図は全て `<名前>/gallery/` に在り (#3345、#3348)、鍵は前の置き場と同じ `parts/<file の名前>` にする
 */
export const BLOCK_FOLDERS = join(here, "../src/blocks");

/** 部品の図の鍵 (`parts/<file の名前>`) と path。ブロックの見本帳の分から集め、鍵の順に並べる */
function partFigures() {
  return readdirSync(BLOCK_FOLDERS)
    .map((name) => join(BLOCK_FOLDERS, name, "gallery"))
    .filter((dir) => existsSync(dir))
    .flatMap((dir) =>
      readdirSync(dir)
        .filter((file) => file.endsWith(".dragon"))
        .map((file) => ({ file: `parts/${file}`, path: join(dir, file) })),
    )
    .sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
}

// 先頭16字 (64 bit) で足りる。repo に残す file を軽くする
const sha = (text) => createHash("sha256").update(text).digest("hex").slice(0, 16);

/** 見本の file の名前と、その原本 (記法の見本は読んだ結果) */
export function sources(api, include = () => true) {
  const files = [
    ...readdirSync(EXAMPLES)
      .filter((file) => file.endsWith(".json") || file.endsWith(".dragon"))
      .map((file) => join("examples", file)),
    ...readdirSync(FIXTURES)
      .filter((file) => file.endsWith(".dragon"))
      .map((file) => join("test/fixtures", file)),
  ].sort();
  return [...files.map((file) => ({ file, path: join(here, "..", file) })), ...partFigures()]
    .filter(({ file }) => include(file))
    .map(({ file, path }) => {
      const text = readFileSync(path, "utf8");
      if (file.endsWith(".json")) return { file, diagram: JSON.parse(text) };
      const parsed = api.parseNotation(text, { lang: file.endsWith(".en.dragon") ? "en" : "ja" });
      if (!parsed.ok) throw new Error(`${file} を読めない: ${JSON.stringify(parsed.errors)}`);
      return { file, diagram: parsed.diagram };
    });
}

/**
 * 見本ごと、描き方ごとの指紋。鍵は `<file>|<描き方>|<svg か layout か timeline か json>`。
 * 記法の見本の `json` は、読んだ原本から組み直した描く処理の形 (`rendered.diagram`) の字の並び。図の id はこの形の字から作る (#3346)
 */
export function fingerprints(api, include) {
  const out = {};
  for (const { file, diagram } of sources(api, include)) {
    for (const [name, options] of Object.entries(VARIANTS)) {
      const rendered = api.renderDiagram(diagram, options);
      if (file.endsWith(".dragon") && name === "default") out[`${file}|parsed|json`] = sha(JSON.stringify(rendered.diagram));
      out[`${file}|${name}|svg`] = sha(rendered.svg);
      out[`${file}|${name}|layout`] = sha(JSON.stringify(rendered.layout));
      out[`${file}|${name}|timeline`] = sha(JSON.stringify(rendered.timeline));
    }
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const api = await import(pathToFileURL(join(here, "../dist/index.js")).href);
  const selected = process.argv[2] === "--examples" ? process.argv.slice(3) : undefined;
  if (
    selected &&
    (!selected.length ||
      selected.some(
        (name) => !/^[\w.-]+\.dragon$/u.test(name) || !existsSync(join(EXAMPLES, name)),
      ))
  ) {
    throw new Error("--examples requires names of existing .dragon example files");
  }
  const existing = selected ? JSON.parse(readFileSync(OUT, "utf8")) : {};
  const include = selected && ((file) => selected.some((name) => file === `examples/${name}`));
  const snapshots = fingerprints(api, include);
  const out = { ...existing, ...snapshots };
  writeFileSync(OUT, `${JSON.stringify(out, null, 2)}\n`);
  console.log(`${Object.keys(snapshots).length} 件の指紋を ${OUT} に書いた`);
}
