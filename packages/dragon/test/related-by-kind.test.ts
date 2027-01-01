/**
 * 関係する検査を選ぶ命令 (`scripts/test-related.mjs`) が、図の種類ごとに狭まることを確かめる (#3763)。
 *
 * 検査は種類を登録しない入口 (`src/core.ts`) と、使う種類の登録の file (`src/kind-use/<種類>.ts`) だけを読む。
 * 登録の file は図の種類の置き場の dir (`src/kinds/`) の外に置く。`src/kinds/` の dir は全て図の種類と数えられる (`scripts/build-blocks.mjs`)。
 * 全ての種類を描く検査は、全ての種類を読む助けの file (`all-kinds.ts`) を読む。
 * 選ぶ命令の規則は変えず、import のつながりが実際に使う種類だけを指すかを、この repo の索引で確かめる。
 * 索引は file を読み込む時に 1 度だけ作る。件ごとに作ると、混んだ機械で 1 件の上限 (10 秒) を超える (#3733)。
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const RUNNER = join(ROOT, "scripts/test-related.mjs");
/** この file の repo の根からの path。自分の字を拒む相手から外す */
const SELF = "packages/dragon/test/related-by-kind.test.ts";
/** 全ての種類を読む助けの file */
const ALL_KINDS_HELPER = "packages/dragon/test/all-kinds.ts";
/** package の名前と package の根。この file が字で書くと、自分が既定の入口と package の根を読むと数えられるので組み立てる */
const PACKAGE_NAME = ["@cardenelabs", "dragon"].join("/");
const PACKAGE_DIR = ["packages", "dragon"].join("/");

interface Runner {
  indexRepo?: (root: string) => unknown;
  choose?: (index: unknown, changed: string[]) => { chosen: string[]; unmapped: string[] };
}
const runner = (await import(RUNNER)) as Runner;
const repoIndex = runner.indexRepo?.(ROOT);

/** 変えた file から選ぶ検査の file */
function pick(changed: string): string[] {
  if (repoIndex === undefined || runner.choose === undefined) throw new Error("scripts/test-related.mjs が indexRepo と choose を書き出さない");
  return runner.choose(repoIndex, [changed]).chosen;
}

const lsFiles = (...paths: string[]): string[] =>
  execFileSync("git", ["-C", ROOT, "ls-files", "--cached", "--others", "--exclude-standard", ...paths], { encoding: "utf8" })
    .split("\n")
    .filter((path) => path !== "" && existsSync(join(ROOT, path)));
const text = (path: string): string => readFileSync(join(ROOT, path), "utf8");
/** 注釈を外す。選ぶ命令が字と import を読む前に外す形と同じ */
const stripComments = (source: string): string => source.replace(/\/\*[\s\S]*?\*\//gu, "").replace(/(^|[^:"'`\\])\/\/[^\n]*/gu, "$1");

/** 検査の file と、検査が読む助けの file。package の検査の dir の全ての code と、見本帳の検査と助けの file */
const TEST_SIDE = lsFiles("packages/dragon/test", "apps/playground-spa/src").filter(
  (path) => /\.(?:tsx?|mjs)$/u.test(path) && path !== SELF && (path.startsWith("packages/dragon/test/") || /\.test\.tsx?$|-support\.ts$/u.test(path)),
);
const PACKAGE_TEST_SIDE = TEST_SIDE.filter((path) => path.startsWith("packages/dragon/test/"));

/** 全ての種類を読む助けの file を読む file。全ての種類を描く検査と名乗る */
const readsAllKinds = (path: string): boolean =>
  path === ALL_KINDS_HELPER ||
  [...stripComments(text(path)).matchAll(/\bfrom\s*["']([^"']+)["']|\bimport\s*["']([^"']+)["']/gu)]
    .map((match) => match[1] ?? match[2] ?? "")
    .some(
      (spec) =>
        spec.startsWith(".") &&
        posix.normalize(posix.join(posix.dirname(path), spec)) ===
          ALL_KINDS_HELPER.replace(/\.ts$/u, ""),
    );

/** 字の中身を、書いた file から見た repo の中の path として読む。読めない時は空 */
function resolved(from: string, literal: string): string[] {
  const trimmed = literal.trim();
  if (
    trimmed === "" ||
    trimmed.includes("${") ||
    /^[a-z]+:/iu.test(trimmed) ||
    trimmed.startsWith("/")
  )
    return [];
  return [
    posix.normalize(trimmed.replace(/^\.\//u, "")),
    posix.normalize(posix.join(posix.dirname(from), trimmed)),
  ].map((path) => path.replace(/\/$/u, ""));
}
const LITERAL = /["'`]([^"'`\n]{1,300})["'`]/gu;
const literalsOf = (source: string): string[] =>
  [...source.matchAll(LITERAL)].map((m) => m[1] ?? "");

/** 既定の入口と、読み込むと全ての種類を登録する file */
const DEFAULT_ENTRY_FILES = new Set(
  ["src/index.ts", "src/render/svg.ts", "src/kinds/all.ts"].map((path) => `${PACKAGE_DIR}/${path}`),
);
const ENTRY_EXTENSIONS = ["", ".ts", ".js", "/index.ts"];

/** file が既定の入口を読む字。package の名前と、既定の入口か全ての種類を登録する file を指す相対の字 */
function defaultEntryReads(path: string): string[] {
  const source = stripComments(text(path));
  const found = new Set<string>();
  for (const literal of literalsOf(source)) {
    if (literal === PACKAGE_NAME) found.add(literal);
    if (!literal.startsWith(".")) continue;
    for (const target of resolved(path, literal)) if (ENTRY_EXTENSIONS.some((ext) => DEFAULT_ENTRY_FILES.has(target + ext))) found.add(literal);
  }
  return [...found];
}

/** dir を歩く file の印。選ぶ命令が、dir の字の下の code も読むと数える形 */
const SCANS = /\breaddir(?:Sync)?\b|\bls-files\b|\bglobSync\b|\bopendir(?:Sync)?\b/u;
/** 下に全ての種類の code を持つ dir。package の根と src の根 */
const WIDE_DIRS = new Set([PACKAGE_DIR, `${PACKAGE_DIR}/src`]);

/** dir を歩く file が書いた、package の根か src の根を指す字 */
function wideWalks(path: string): string[] {
  const source = stripComments(text(path));
  if (!SCANS.test(source)) return [];
  return literalsOf(source).filter((literal) => resolved(path, literal).some((target) => WIDE_DIRS.has(target)));
}

/** 種類の置き場の dir と、そのうち後から読む種類 (`kind.ts` に `later: true` を書く種類) */
const KIND_DIRS = lsFiles(`${PACKAGE_DIR}/src/kinds`)
  .map((path) => /^packages\/dragon\/src\/kinds\/([^/]+)\/kind\.ts$/u.exec(path)?.[1])
  .filter((name): name is string => name !== undefined)
  .sort();
const LATER = KIND_DIRS.filter((kind) => /^\s*later: true,?$/mu.test(text(`${PACKAGE_DIR}/src/kinds/${kind}/kind.ts`)));

/** 描く所を変えた時に、全ての種類を描く検査を確かめる file */
const KIND_DRAWS = ["src/render/pipe.ts", "src/render/venn.ts", "src/kinds/sequence/layout.ts", "src/kinds/architecture/layout.ts"].map((path) => `${PACKAGE_DIR}/${path}`);
/** 全ての種類を描くと決まっている検査 */
const ALL_KIND_TESTS = ["packages/dragon/test/examples.test.ts", "packages/dragon/test/export.test.ts", "packages/dragon/test/light-entry.test.ts", "apps/playground-spa/src/lib/playground.test.ts"];

it("related-runtime-skips-dist-in-urls", () => {
  const table = JSON.parse(text("test-support/related-table.json")) as {
    runtime: { pattern: string }[];
  };
  const rules = table.runtime.map(({ pattern }) => new RegExp(pattern, "u"));
  expect(
    rules.some((rule) =>
      rule.test(
        'const script = "https://cdn.jsdelivr.net/npm/@cardenelabs/dragon@0.97/dist/cdn/dragon.js";',
      ),
    ),
  ).toBe(false);
  expect(rules.some((rule) => rule.test('join(ROOT, "dist/cdn")'))).toBe(true);
  expect(rules.some((rule) => rule.test('const entry = "../dist/index.js";'))).toBe(true);
});

describe("図の種類の描く所を変えた時に選ぶ検査の数 (#3763)", () => {
  // 受け渡し図の見本の検査 (`apps/playground-spa/src/lib/cards-examples.test.ts`、#3846) は、既定の入口`@cardenelabs/dragon`で見本を読み、入口がどの種類の記法も読むので、どの種類を変えても選ぶ。お金の流れ図とベン図と順の図の上限を1つずつ上げた (#3876で取り込んだ時に数え直した)。
  // その検査は見本の記法を読んで見本帳と棚に載るかを比べるだけで、図を描かない
  // 記法とHTMLの形の変換の検査 (`html-form.test.ts`、#3908) は全ての見本を変換するので全ての種類を読み、頁に置いたHTMLの形の図の検査 (`html-form-browser.test.ts`、#3908) は入口の build を読むので、どちらもどの種類を変えても選ぶ。お金の流れ図とベン図と順の図の上限を2つずつ上げた。
  // 変換の検査は図を描かず、頁の検査は小さなシーケンス図を1枚だけ Chromium で開く
  // 判定表の書き出しの検査 (`judge-export.test.ts`、#3923) は、既定の入口`@cardenelabs/dragon`で表を書き出し、入口がどの種類の記法も読むので、どの種類を変えても選ぶ。上限を1つ上げた (#3934で本線を取り込んだ時に数え直した)
  // SVGの書き出しの検査 (`export-svg.test.ts`、#3891) は組み上げた命令 (`dist/cli.js`) を起こし、判定表の絵の検査 (`judge-picture.test.ts`、#3891) は図の言語を決める`src/words.ts`を読んで全てのブロックの登録を読むので、どちらもどの種類を変えても選ぶ。上限を2つ上げた (#3950)
  // SVGの書き出しの検査は小さなシーケンス図を1枚書き出し、判定表の絵の検査は判定表だけをjsdomで描く
  // 埋め込んだ頁の帯から書き出す判定表の検査 (`frame-judge-picture.test.ts`、#3945) は組み上げた帯の部品 (`dist/frame.js`) を読むので、どの種類を変えても選ぶ。上限をもう1つ上げた (#3950)
  // 寄って追う図の検査 (`follow-zoom.test.ts`、#3871) は準備の段で全ての種類の登録を読み、印刷の検査 (`player-print.test.ts`、#3956) は組み上げたCDNの入口を読むので、どの種類を変えても選ぶ。上限を2つ上げた (#3966)
  // 取り消しの札の検査 (`pipe-revert-tag.test.ts`、#3974) はお金の流れ図の登録だけを読むが、お金の流れ図を変えた時に選ぶ。お金の流れ図の上限を1つ上げた (#3977)。
  // 記録した指紋と比べる描き方の組は、全部入りの入口を読まない`scripts/snapshot-variants.mjs`から読むので、他の種類の描く所を変えても選ばない
  // 頁に置いた図を決めた段で止める検査 (`page-step.test.ts`、#3831) はシーケンス図の登録だけを読み、シーケンス図を変えた時に選ぶ。順の図の上限を1つ上げた (#3977)
  // 値の札の収まりの検査 (`pipe-plate-fit.test.ts`、#3990) はお金の流れ図の札を描いて確かめるので、お金の流れ図を変えた時に選ぶ。お金の流れ図の上限を1つ上げた (#4002)
  // 判定表の札の検査 (`judge-note.test.ts`、#3890) は説明の頁の部品 (`page-blocks`) と頁の書き出しを読み、それがどの種類の記法も読むので、どの種類を変えても選ぶ。上限を1つ上げた (#4012)
  // 説明の頁の検索 (`page-search.test.ts`、#3897) と確かめる問いの印 (`page-quiz-marks.test.ts`、#3898) と日本語と英語の組 (`page-lang-pair.test.ts`、#3899) の検査も、
  // Node の入口で説明の頁を書き出し、入口がどの種類の記法も読むので、どの種類を変えても選ぶ。上限を3つ上げた (#4061)
  // 担当表の目盛りの札の検査 (`lineup-gauge-card.test.ts`、#4040) も、Markdown の頁の`note: pop`を確かめるために Node の入口で頁を書き出すので、どの種類を変えても選ぶ。上限を1つ上げた (#4066)
  // 選べる図の場面の見た目の検査 (`try-scenes.test.ts` と `try-scenes-browser.test.ts`、#3873) は、`dragon check` の誤りの文と書き出しの絵を確かめるために Node の入口と書き出しを読み、
  // 入口がどの種類の記法も読むので、どの種類を変えても選ぶ。上限を2つ上げた (#4083)
  // 説明の頁の明暗の切り替えの検査 (`page-theme.test.ts`、#4086) は、図を載せた説明の頁を書き出すので、どの種類を変えても選ぶ。
  // お金の流れ図とベン図と順の図の上限を1つずつ上げた (#4086)
  // 操作を受け入れる検査 (`interactive-accept-gather.test.ts`、#4052) は、どの種類も読む使い方の頁の文を確かめるので、どの種類を変えても選ぶ。
  // 試す頁のCSSの検査 (`try-page-css.test.ts`、#3965) は、どの種類も読む`export-support`から頁を書き出すので、どの種類を変えても選ぶ。
  // 置くだけで描くscriptの検査 (`standalone.test.ts`、#4099) は、どの種類も読む`all-kinds`から既定の入口を読むので、どの種類を変えても選ぶ。
  // お金の流れ図とベン図と順の図の上限を3つずつ上げた (#4099)
  // 組み上げた見本帳で全ての種類の図を描く検査 (`catalog-faces.test.ts`、#4112、`editor-html-tab.test.tsx`、#4113、`editor-playback.test.tsx`、#4114) の分も、お金の流れ図とベン図と順の図の上限を3つずつ上げた (#4133)
  // 全ての種類を描く`player-dispose.test.ts`、全部入りと軽い入口を比べる`try-validate.test.ts`、軽い入口で購入の図を描く`checkout.test.ts`、書き出しの準備の段を読むGIFの速さの検査`export-gif-rates.test.ts`、組み立てた頁でお金の流れ図を確かめる`pipe-scroller-focusable-browser.test.ts`、お金の流れ図とシーケンス図を比べる`pipe-scroller-focusable.test.ts`の6つも、どれも全ての種類を遅れて読む口を持つ入口を読むので選ぶため、上限を6つ上げた (#4154)
  // 色味ごとの止め絵のコントラストを確かめる`palette-contrast-browser.test.ts` (#4140) も、全ての種類を描く助けの file を読むので選ぶため、上限を1つ上げた (#4154)
  // 幅390と320で全見本の字を測る`narrow-text-browser.test.ts` (#4141) は組み立てた`dist`の1行の入口を読むので、どの種類を変えても選ぶ。
  // お金の流れ図とシーケンス図の見せ方を確かめる`fixed-view-size.test.ts` (#4141) はお金の流れ図とシーケンス図の登録を読むので、その2つを変えた時に選ぶ。上限を2つ上げた (#4160)
  // 割り当て図と対比図の検査 (`stock-diagram.test.ts`、#4178) は、既定の入口と軽い入口と 1 file の再生の script (`player.global.js`) を組み立てた`dist`から読むので、どの種類を変えても選ぶ。
  // 1 file の再生の script と軽い入口で描けることが受入条件なので、`dist`を読まない形にできない。お金の流れ図とベン図と順の図の上限を1つずつ上げた (#4178)
  // 組み立てたサイトの字を読む検査 (`code-highlight.test.ts`、#4203、`site-layout.test.ts`、#4201) と、全ての見本を開くエディタの絞り込みの検査 (`shelf-search.test.tsx`、#4207) は、どの種類を変えても選ぶ。3つの上限を3つずつ上げた (#4207)
  // 配管の描画だけを包む依存を外した後は183件。35種類向けに追加された書き出し・見本・操作の検査と、配管の新しい並べ方の検査が旧165件に加わった。
  it("related-pipe-draw-picks-at-most-186", () => {
    const chosen = pick(`${PACKAGE_DIR}/src/render/pipe.ts`);
    expect(
      chosen.length,
      `render/pipe.ts で選んだ検査の file が ${chosen.length}`,
    ).toBeLessThanOrEqual(186);
  });

  // 全ての種類の全体図の部品を数える検査 (`overview-all-kinds.test.ts`、#3852) は、どの種類を変えても選ぶので、ベン図と順の図の上限を 1 つずつ上げた。
  // その検査は並べ方だけを数えて絵もブラウザも読まないので、選ばれても 1 回の実行を数秒しか延ばさない
  // 押すと出る札の検査 (`note-pop.test.ts`、#3877) は、どの種類の図も載せる Markdown の頁を書き出すので、ベン図と順の図の上限をもう 1 つずつ上げた。
  // その検査も jsdom で小さな図を数枚描くだけで、ブラウザを読まない
  // 公開する README の検査 (`readme-public.test.ts`、#3881) は、README の図の種類の一覧を `src/kinds/index` と比べるので、どの種類を変えても選ぶ。ベン図と順の図の上限をもう 1 つずつ上げた。
  // その検査は README と種類の一覧の字を比べるだけで、図を描かない
  // 説明の頁の検査 (`page-guide.test.ts`、#3876) は、Node の入口の `exportPage` で頁を書き出し、入口がどの種類の記法も読むので、どの種類を変えても選ぶ。ベン図と順の図の上限をもう 1 つずつ上げた。
  // その検査はシーケンス図と構成図を 1 枚ずつ載せた頁を Chromium で 2 回開き、ベン図を描かない
  // 受け渡し図の見本の検査 (#3846) も選ぶので、上限をもう1つ上げた (理由はお金の流れ図の上限の上に書いた)
  // 記法とHTMLの形の変換の検査と頁に置いたHTMLの形の図の検査 (#3908) も選ぶので、上限を2つ上げた (理由はお金の流れ図の上限の上に書いた)
  // 判定表の書き出しの検査 (#3923) も選ぶので、上限を1つ上げた (理由はお金の流れ図の上限の上に書いた)
  // SVGの書き出しの検査と判定表の絵の検査 (#3891) と、埋め込んだ頁の帯から書き出す判定表の検査 (#3945) も選ぶので、上限を3つ上げた (理由はお金の流れ図の上限の上に書いた、#3950)
  // 寄って追う図の検査 (#3871) と印刷の検査 (#3956) も選ぶので、上限を2つ上げた (理由はお金の流れ図の上限の上に書いた、#3966)
  // 判定表の札の検査 (#3890) も選ぶので、上限を1つ上げた (理由はお金の流れ図の上限の上に書いた、#4012)
  // 説明の頁の検索と確かめる問いの印と日本語と英語の組の検査 (#3897、#3898、#3899) も選ぶので、上限を3つ上げた (理由はお金の流れ図の上限の上に書いた、#4061)
  // 担当表の目盛りの札の検査 (#4040) も選ぶので、上限を1つ上げた (#4066)
  // 選べる図の場面の見た目の2つの検査 (#3873) も選ぶので、上限を2つ上げた (理由はお金の流れ図の上限の上に書いた、#4083)
  // 説明の頁の明暗の切り替えの検査 (#4086) も選ぶので、上限を1つ上げた (理由はお金の流れ図の上限の上に書いた)
  // 操作を受け入れる検査と試す頁のCSSの検査と置くだけで描くscriptの検査 (#4052、#3965、#4099) も選ぶので、上限を3つ上げた (理由はお金の流れ図の上限の上に書いた)
  // 組み上げた見本帳で全ての種類の図を描く3つの検査 (#4112、#4113、#4114) と、ベン図を描く所を読む検査 (`player.test.ts`、#4114) も選ぶので、上限を4つ上げた (見本帳の検査の理由はお金の流れ図の上限の上に書いた、#4133)
  // 全ての種類を描く`player-dispose.test.ts`、全部入りと軽い入口を比べる`try-validate.test.ts`、軽い入口で購入の図を描く`checkout.test.ts`、書き出しの準備の段を読むGIFの速さの検査`export-gif-rates.test.ts`、組み立てた頁でお金の流れ図を確かめる`pipe-scroller-focusable-browser.test.ts`の5つも、どれも全ての種類を遅れて読む口を持つ入口を読むので選ぶため、上限を5つ上げた (#4154)
  // 色味ごとの止め絵のコントラストを確かめる`palette-contrast-browser.test.ts` (#4140) も、全ての種類を描く助けの file を読むので選ぶため、上限を1つ上げた (#4154)
  // 幅390と320で全見本の字を測る`narrow-text-browser.test.ts` (#4141) は組み立てた`dist`の1行の入口を読むので、どの種類を変えても選ぶ。上限を1つ上げた (#4160)
  // 割り当て図と対比図の検査 (#4178) も選ぶので、上限を1つ上げた (理由はお金の流れ図の上限の上に書いた)
  // 旧146件から163件。35種類を対象にした書き出し・見本・操作の検査が増えた分を数え、他の種類だけを読む検査は外した。
  it("related-venn-draw-picks-at-most-166", () => {
    const chosen = pick(`${PACKAGE_DIR}/src/render/venn.ts`);
    expect(
      chosen.length,
      `render/venn.ts で選んだ検査の file が ${chosen.length}`,
    ).toBeLessThanOrEqual(166);
  });

  // jsDelivr の入口を読む検査 (`pipe-ahead.test.ts`、#3753) は、入口が読む軽い入口がシーケンス図の登録を最初から読むので選ばれる
  // 命令 (`src/cli.ts`) も書き出しから軽い入口を通ってシーケンス図の登録を読むので、命令を包んで走らせる検査は`overlap-cli.test.ts`の1つのfileに集める (#3837)
  // 説明の頁の検査 (`page-guide.test.ts`、#3876) も、見本の頁にシーケンス図を載せて書き出すので選ばれる。上限を 1 つ上げた
  // 受け渡し図の見本の検査 (#3846) は既定の入口からどの種類の記法も読むので選ばれ、カードの図の検査 (`cards-diagram.test.ts`、#3846) は`cards`と`refuse`をシーケンス図の箱の名札に使えるかを読むためにシーケンス図の登録を読むので選ばれる。上限を2つ上げた
  // 記法とHTMLの形の変換の検査と頁に置いたHTMLの形の図の検査 (#3908) も選ぶので、上限を2つ上げた (理由はお金の流れ図の上限の上に書いた)
  // 判定表の書き出しの検査 (#3923) は小さなシーケンス図も書き出すので選ばれる。上限を1つ上げた
  // SVGの書き出しの検査と判定表の絵の検査 (#3891) と、埋め込んだ頁の帯から書き出す判定表の検査 (#3945) も選ぶので、上限を3つ上げた (理由はお金の流れ図の上限の上に書いた、#3950)
  // 寄って追う図の検査 (#3871) と印刷の検査 (#3956) も選ぶので、上限を2つ上げた (理由はお金の流れ図の上限の上に書いた、#3966)
  // 判定表の札の検査 (#3890) も選ぶので、上限を1つ上げた (理由はお金の流れ図の上限の上に書いた、#4012)
  // 説明の頁の検索と確かめる問いの印と日本語と英語の組の検査 (#3897、#3898、#3899) も選ぶので、上限を3つ上げた (理由はお金の流れ図の上限の上に書いた、#4061)
  // 担当表の目盛りの札の検査 (#4040) も選ぶので、上限を1つ上げた (#4066)
  // 選べる図の場面の見た目の2つの検査 (#3873) も選ぶので、上限を2つ上げた (理由はお金の流れ図の上限の上に書いた、#4083)
  // 説明の頁の明暗の切り替えの検査 (#4086) も選ぶので、上限を1つ上げた (理由はお金の流れ図の上限の上に書いた)
  // 操作を受け入れる検査と試す頁のCSSの検査と置くだけで描くscriptの検査 (#4052、#3965、#4099) も選ぶので、上限を3つ上げた (理由はお金の流れ図の上限の上に書いた)
  // 組み上げた見本帳で全ての種類の図を描く3つの検査 (#4112、#4113、#4114) も選ぶので、上限を3つ上げた (理由はお金の流れ図の上限の上に書いた、#4133)
  // 全ての種類を描く`player-dispose.test.ts`、全部入りと軽い入口を比べる`try-validate.test.ts`、軽い入口で購入の図を描く`checkout.test.ts`、書き出しの準備の段を読むGIFの速さの検査`export-gif-rates.test.ts`、組み立てた頁でお金の流れ図を確かめる`pipe-scroller-focusable-browser.test.ts`、お金の流れ図とシーケンス図を比べる`pipe-scroller-focusable.test.ts`の6つも、どれも全ての種類を遅れて読む口を持つ入口を読むので選ぶため、上限を6つ上げた (#4154)
  // 色味ごとの止め絵のコントラストを確かめる`palette-contrast-browser.test.ts` (#4140) も、全ての種類を描く助けの file を読むので選ぶため、上限を1つ上げた (#4154)
  // 幅390と320で全見本の字を測る`narrow-text-browser.test.ts` (#4141) は組み立てた`dist`の1行の入口を読むので、どの種類を変えても選ぶ。
  // お金の流れ図とシーケンス図の見せ方を確かめる`fixed-view-size.test.ts` (#4141) はお金の流れ図とシーケンス図の登録を読むので、その2つを変えた時に選ぶ。上限を2つ上げた (#4160)
  // 割り当て図と対比図の検査 (#4178) も選ぶので、上限を1つ上げた (理由はお金の流れ図の上限の上に書いた)
  // 旧195件から216件。35種類を対象にした検査に加え、時系列図の返事と閲覧用の配置を実際に描く検査が増えた。
  it("related-sequence-layout-picks-at-most-219", () => {
    const chosen = pick(`${PACKAGE_DIR}/src/kinds/sequence/layout.ts`);
    expect(
      chosen.length,
      `kinds/sequence/layout.ts で選んだ検査の file が ${chosen.length}`,
    ).toBeLessThanOrEqual(219);
  });

  it("related-pipe-draw-skips-other-kind-tests", () => {
    const chosen = pick(`${PACKAGE_DIR}/src/render/pipe.ts`);
    const others = ["venn-diagram.test.ts", "clock-look.test.ts", "er-diagram.test.ts"].map((name) => `${PACKAGE_DIR}/test/${name}`);
    expect(
      others.filter((path) => chosen.includes(path)),
      "配管の図を描かないのに render/pipe.ts で選ばれた種類の検査",
    ).toEqual([]);
  });
});

describe.for(KIND_DRAWS)("%s", (changed) => {
  it("related-all-kind-tests-picked-for-every-kind", () => {
    const chosen = pick(changed);
    const declared = PACKAGE_TEST_SIDE.filter((path) => /\.test\.(?:tsx?|mjs)$/u.test(path) && readsAllKinds(path));
    expect(
      [...ALL_KIND_TESTS, ...declared].filter((path) => !chosen.includes(path)),
      `${changed} を変えた時に選ばれない、全ての種類を描く検査`,
    ).toEqual([]);
  });
});

describe("種類の登録と検査の読み方の書き忘れを拒む (#3763)", () => {
  it("kind-registrations-match-kind-folders", () => {
    expect(KIND_DIRS.length, "種類の置き場を数えられない").toBeGreaterThan(2);
    const all = stripComments(text(`${PACKAGE_DIR}/src/kinds/all.ts`));
    // 軽い入口とブラウザ用の入口で共通の登録を読み、後から読む種類は loadFor の側で読む。
    const light = ["light.ts", "light-browser.ts", "light-load.ts"]
      .map((file) => stripComments(text(`${PACKAGE_DIR}/src/${file}`)))
      .join("\n");
    const missing: string[] = [];
    for (const kind of KIND_DIRS) {
      if (!existsSync(join(ROOT, PACKAGE_DIR, "src/kind-use", `${kind}.ts`))) missing.push(`${kind} の登録の file (src/kind-use/${kind}.ts)`);
      if (!new RegExp(`\\bimport\\s*["']\\.\\./kind-use/${kind}["']`, "u").test(all)) missing.push(`${kind} を kinds/all.ts が読む行`);
      const lightReads = LATER.includes(kind)
        ? new RegExp(`\\b${kind}:\\s*\\(\\)\\s*=>\\s*import\\(["']\\./(?:kinds|kind-use)/${kind}["']\\)`, "u")
        : new RegExp(`\\bimport\\s*["']\\./kind-use/${kind}["']`, "u");
      if (!lightReads.test(light)) missing.push(`${kind} を light.ts か light-load.ts が読む行`);
    }
    expect(missing, "種類の置き場の一覧に在るのに欠けた登録").toEqual([]);
  });

  it("tests-read-default-entry-only-through-all-kinds", () => {
    expect(PACKAGE_TEST_SIDE.length, "package の検査の file を数えられない").toBeGreaterThan(10);
    const offenders = PACKAGE_TEST_SIDE.filter((path) => !readsAllKinds(path))
      .map((path) => ({ path, reads: defaultEntryReads(path) }))
      .filter(({ reads }) => reads.length > 0)
      .map(({ path, reads }) => `${path} (${reads.join("、")})`);
    expect(offenders, "全ての種類を読む助けの file を通らずに既定の入口を読む file").toEqual([]);
  });

  it("tests-skip-package-root-walks", () => {
    expect(TEST_SIDE.length, "検査の file を数えられない").toBeGreaterThan(10);
    const offenders = TEST_SIDE.filter((path) => !readsAllKinds(path))
      .map((path) => ({ path, walks: wideWalks(path) }))
      .filter(({ walks }) => walks.length > 0)
      .map(({ path, walks }) => `${path} (${walks.join("、")})`);
    expect(offenders, "package の根か src の根の字と dir を歩く処理を同じ file に書く file").toEqual([]);
  });

  it("registry-reads-no-kind-file", () => {
    const path = `${PACKAGE_DIR}/src/kinds/registry.ts`;
    const lines = stripComments(text(path))
      .split("\n")
      .filter((line) => /\b(?:import|export)\b[^;]*\bfrom\s*["']\.\/([^"'/]+)["']/u.test(line))
      .filter((line) => KIND_DIRS.some((kind) => new RegExp(`from\\s*["']\\./${kind}["']`, "u").test(line)));
    expect(lines, "登録簿が種類の file を読む行").toEqual([]);
  });
});
