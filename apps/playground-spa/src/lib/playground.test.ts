/**
 * 公開する頁の build の結果 (#2995)。
 *
 * build した頁の大きさと、最初に読む script の中身と、CSP と、経路の写しを、頁を開かずに確かめる (#3585)。
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";

import { BLOCK_USES } from "../catalog/blocks-uses.gen";
import { KINDS } from "../catalog/catalog";
import { PARTS } from "../catalog/parts";
import { EMBED_PATH, EMBEDDING_PATH, PATHS } from "../site/routes";
import { atLoad } from "../../../../packages/dragon/test/at-load";
import { casesNamed } from "../../../../packages/dragon/test/export-support";
import { builtDir, bundleSizes, firstLoadFiles, pageSources } from "./playground-support";

/** 画面の経路 (頁の置き場の後ろ)。帯の行き先の経路の表と、埋め込みの頁の経路 (#3700) と、組み込みの見本の頁の経路 (#3701) と、カタログの分類から導く (#3157) */
const screenRoutes = (): string[] => {
  const relative = (path: string): string => path.slice(PATHS.home.length);
  return [
    ...Object.values(PATHS).map(relative).filter((path) => path !== ""),
    relative(EMBED_PATH),
    relative(EMBEDDING_PATH),
    ...KINDS.map((kind) => `${relative(PATHS.catalog)}/${kind}`),
    ...PARTS.map((part) => `${relative(PATHS.catalog)}/part/${part.id}`),
  ].sort();
};

/** ブロックの置き場 */
const BLOCKS = join(__dirname, "../../../../packages/dragon/src/blocks");
/** 部品の説明 (各ブロックの `gallery/desc.ts`) を持つブロック */
const DESC_BLOCKS = readdirSync(BLOCKS)
  .filter((name) => existsSync(join(BLOCKS, name, "gallery", "desc.ts")))
  .sort();

// 塊ごとの gzip の大きさを数えると、混んだ機械で 1 件の上限 (10 秒) を超えた (#3738)。file を読み込む段で数え、件はその大きさを読む
const SIZES = await atLoad("build した頁の塊ごとの gzip の大きさを数える", () => bundleSizes(builtDir()));

// 全てのブロックの説明を 1 件で読むと、混んだ機械で 1 件の上限 (10 秒) を超えた (#3738)。
// 説明の字と、build した頁が最初に読む script は file を読み込む段で読み、件はブロックごとに分ける
const PART_DESCS = await atLoad("ブロックの説明の字と、最初に読む script を読む", async () => ({
  descs: Object.fromEntries(
    await Promise.all(
      DESC_BLOCKS.map(
        async (name) =>
          [
            name,
            Object.values(
              (
                (await import(/* @vite-ignore */ join(BLOCKS, name, "gallery", "desc.ts"))) as {
                  desc: Record<string, string>;
                }
              ).desc,
            ),
          ] as const,
      ),
    ),
  ),
  first: firstLoadFiles(builtDir())
    .filter((name) => name.endsWith(".js"))
    .map((name) => readFileSync(join(builtDir(), "assets", name), "utf8"))
    .join("\n"),
}));

describe("公開する頁 (#2995)", () => {

  // 上限は 250KB で始め、#3199 で 270KB にした。図の種類が 5 つになり、記法の語ごとに全ての図の種類と 2 つの言葉の
  // 見本帳の部品を置く決まりのため、語を 1 つ足すと 1KB ほど増える。#3199 の前の main で残りが 1.3KB しか無かった。
  // #3239 で 290KB にした。列の図を足すと 266.2KB から 277.6KB に増える (検査の関数 3.5KB、部品と見本の記法 5KB、描く部品 3KB)
  // #3246 で、上限を頁が最初に読む script と CSS に当てる形にした。見本と部品の図の記法は後から読む塊に分け、
  // 全部の塊の合計は分けてもほぼ減らないので上限を当てず、前の記録と同じ数え方で比べられるよう落ちた時の文に並べる
  it("page-bundle-within-budget", () => {
    const sizes = SIZES.get();
    const first = firstLoadFiles(builtDir());
    const kb = (bytes: number): string => `${(bytes / 1024).toFixed(1)}KB`;
    const sum = (names: string[]): number => names.reduce((a, name) => a + (sizes[name] ?? 0), 0);
    const all = sum(Object.keys(sizes));
    const loaded = sum(first);
    expect(first.length, "build した頁が最初に読む script と CSS が無い").toBeGreaterThan(0);
    expect(first.filter((name) => sizes[name] === undefined), "最初に読む file が build の assets に無い").toEqual([]);
    const report = `最初に読む script と CSS が gzip で ${kb(loaded)} (${JSON.stringify(Object.fromEntries(first.map((name) => [name, sizes[name]])))})、全部の塊の合計が ${kb(all)}`;
    expect(loaded, report).toBeLessThanOrEqual(290 * 1024);
    // 種類の描く部品を後から読む形 (#3248) と、使い方とカタログの頁を後から読む形 (#3280) にした分を確かめる。
    // #3280 の前の実測は 226.8KB で後の実測は 203.0KB。#3292 で字の `@font-face` を外して 168.5KB にした。#3248 の時と同じく余裕を約 10KB 残す。
    // 列の図の見直し (#3354) で 178.8KB になり、原本の版2 (#3346) の組み直しと版1の移しがどの頁でも最初に要るので 180.3KB になった。
    // 版1を読む処理はその場で答えを返すため後から読めず、上限を 181KB に上げた。図が使うブロックだけを読む軽い入口 (#3349) で下げる
    // 試す図 (#3337) の記法を読む処理と形の検査はほかの種類と同じく最初に要り、191.8KB になったので、本人が選んで上限を 193KB に上げた
    // 図が使うブロックだけを読む軽い入口 (#3349) で、後から読む種類の個別ブロックの読み方が最初の script から抜けて 181.1KB になった。余裕を約 10KB 残して上限を 191KB に下げた
    // 記法から読んだ図は描く時に原本の形の検査を省き、検査は原本の JSON を描く時だけ後から読むので、上限を 10KB 下げて 181KB にした (#3400)
    // 狭い枠で配管の図を読める大きさから始める処理 (#3483) が置いた時に要り、181.1KB になったので、本人が選んで上限を 182KB に上げた
    // 編集画面の欄の境目のつまみ (#3612) は編集画面を開いた時から要り、181.9KB から 183.3KB になったので、本人が選んで上限を 184KB に上げた
    // 英語の画面の字と最初の見本 3 枚の英語の記法と編集画面の棚の雛形を後から読む塊へ移し (#3646)、183.9KB から 177.1KB になった
    // Tracelythが使う再生の部品のキャンバス式の窓 (Tracelyth #197) を取り込み (#3761)、185.3KB になったので、本人が選んで上限を 186KB に上げた
    // その後の取り込みで186.2KBになって上限を超えたので、最初の表示に要らない更新履歴の頁と見つからない頁を後から読む塊へ移し、185.4KBにした (#3832)
    // その後の取り込みで再び186.2KBになったので、部品の頁の経路を確かめるだけで最初の script に入っていた部品の表と使い方の表をカタログの頁の塊へ移した (#3868)
    // 目盛りを足して186.3KBになったので、更新履歴の頁と見つからない頁と組み込みの見本の頁だけが使う字を、最初に読む言葉の表から各頁と一緒に後から読む塊へ移し、185.7KBにした (#3880)
    // 0.90.0の前の取り込みで186.2KBになったので、後から読む列の図と配管の図の再生の部品だけが使う語を、最初に読む言葉の表から各図の置き場へ移し、185.7KBにした (#4046)
    // 軽い入口がHTMLの形の変換を隣のfileから出す形 (#4109) で変換は最初に読む塊から外れたが、軽い入口の共有の部品の塊の分かれ方が変わってgzipで約0.8KB縮みにくくなり、186.7KBになったので、本人が選んで上限を187KBに上げた
    expect(loaded, report).toBeLessThanOrEqual(187 * 1024);
    // 分ける前は最初に読む量が全部の合計と同じだった (0.44.0 の後の main で 277.59KB)。見本と部品の図の記法は gzip で 20KB を超えるので、
    // 外せば全部の合計より 20KB 以上小さくなる
    expect(all - loaded, report).toBeGreaterThanOrEqual(20 * 1024);
  });

  // 崩れの検査 (#3484) は `dragon check --layout` と `checkLayoutText` だけが使う。描くだけの頁が最初に読むと、
  // 使わない部品の分だけ上の上限を押し上げるので、崩れの種類の名前で最初の script に入っていないことを確かめる (#3494)
  it("first-load-carries-no-layout-check", () => {
    const first = firstLoadFiles(builtDir())
      .filter((name) => name.endsWith(".js"))
      .map((name) => readFileSync(join(builtDir(), "assets", name), "utf8"))
      .join("\n");
    expect(first.length, "build した頁が最初に読む script が無い (走査の空振り)").toBeGreaterThan(0);
    // 枠に沿って近すぎる線と枠に接する字 (#3526) も、崩れの確かめだけが持つ
    const kinds = [
      "badges-close",
      "lines-close",
      "badge-off-shape",
      "slot-outside-shape",
      "text-outside-shape",
      "part-outside-frame",
      "panel-edge",
      "label-off-line",
      "label-on-line",
      "label-on-frame",
      "title-outside-ring",
      "line-crosses-text",
      "chip-over-part",
      "pipe-behind-box",
      "pipes-merged",
      "valve-near-pipe",
      "line-near-border",
      "line-behind-box",
      "text-touches-border",
      "badge-on-frame",
    ];
    expect(
      kinds.filter((kind) => first.includes(`"${kind}"`) || first.includes(`'${kind}'`) || first.includes(`\`${kind}\``)),
      "最初に読む script に在る崩れの種類の名前",
    ).toEqual([]);
  });

  // 部品の使い方の表 (各ブロックの `gallery/uses.ts`) はカタログの頁だけが見本を探すのに使う。最初に読む script に入ると、
  // 67 件の表が gzip で約 3KB 上の上限を押し上げるので、表の鍵 (`head:axis` など) が最初の script に無いことを確かめる (#3868)
  it("first-load-skips-part-uses", () => {
    const { first } = PART_DESCS.get();
    const keys = Object.values(BLOCK_USES).flatMap((uses) => Object.keys(uses));
    expect(keys.length, "部品の使い方の表の鍵を数えられない").toBeGreaterThan(0);
    expect(first.length, "build した頁が最初に読む script が無い (走査の空振り)").toBeGreaterThan(0);
    expect(
      keys.filter((key) => first.includes(JSON.stringify(key))),
      "最初に読む script に在る部品の使い方の表の鍵",
    ).toEqual([]);
  });

  // 部品の説明 (各ブロックの `gallery/desc.ts`) は部品の頁だけが見せる。最初に読む script に入ると、日英で 100 件を超える字が
  // gzip で 7KB ほど上の上限を押し上げるので、どの説明の字も最初の script に入っていないことを確かめる (#3531)
  describe.for(DESC_BLOCKS)("%s", (block) => {
    it("first-load-carries-no-part-desc", () => {
      const { descs, first } = PART_DESCS.get();
      const own = descs[block] ?? [];
      expect(own.length, `${block} の部品の説明の字を数えられない`).toBeGreaterThan(0);
      expect(first.length, "build した頁が最初に読む script が無い (走査の空振り)").toBeGreaterThan(0);
      expect(
        own.filter((desc) => first.includes(desc) || first.includes(JSON.stringify(desc).slice(1, -1))).map((desc) => desc.slice(0, 40)),
        "最初に読む script に在る部品の説明の字",
      ).toEqual([]);
    });
  });

  // 全てのブロックの説明を 1 件で読むと、混んだ機械で 1 件の上限 (10 秒) を超えた (#3738)。ブロックごとの件に分ける
  it("part-desc-cases-follow-blocks", ({ task }) => {
    expect(DESC_BLOCKS.length, "部品の説明を数えられない (gallery/desc.ts が無い)").toBeGreaterThan(1);
    expect(casesNamed(task.file, "first-load-carries-no-part-desc").sort(), "ブロックごとの件").toEqual(DESC_BLOCKS);
    // ブロックごとに分けた件は、全ての説明の字を合わせた重さを見ないので、ここで見る。
    // 外した字が最初の script をどれだけ軽くしたか。説明の字を足して gzip で比べる
    const { descs, first } = PART_DESCS.get();
    const gz = (text: string): number => gzipSync(Buffer.from(text)).length;
    expect(gz(`${first}\n${Object.values(descs).flat().join("\n")}`) - gz(first), "部品の説明の字を外しても、最初に読む script が gzip で 5,000 バイト軽くならない").toBeGreaterThanOrEqual(5000);
  });

  it("page-draws-with-package-parts", () => {
    const sources = pageSources();
    expect(sources.length, "頁の source が無い").toBeGreaterThan(0);
    for (const [path, text] of sources) {
      // 図を描くのは package の部品だけ。頁の側で SVG を組まない
      expect(text, `${path} が SVG を組んでいる`).not.toMatch(/createElementNS|<svg\b/u);
      // package の中の file を直に読まず、公開している入口から読む。字の入口は使い方の頁の本文が `` ` `` で囲んで名指す (#3155)。図の部品は軽い入口から読む (#3248)
      // ブロックの置き場の見本帳の分 (`packages/dragon/src/blocks/<名前>/gallery/`) と、その型 (`packages/dragon/src/blocks/gallery.ts`) だけは、見本帳が直に読む。
      // package の入口はこの分を持たないため (#3345)。型の file は型だけを持ち、棚の部品と見本を探す関数に見本帳が渡す道具の形を決める (#3350)
      // 編集画面の書き出すの釦は、図を画像にする入口 (`@cardenelabs/dragon/capture`) を釦を押した時に読む (#3644)
      // 埋め込みの頁は、外の頁に置く図と同じSDKの入口 (`@cardenelabs/dragon/embed`) で図を置く。頁は後から読む塊で、最初に読む script に入らない (#3700)
      // カタログの見本の札は、図を組み込んだ先と同じ帯の頭を帯の入口 (`@cardenelabs/dragon/header`) で作る。入口は帯の頭だけを持ち、図の部品を持たない (#3713)
      expect(text, `${path} が package の中の file を直に読んでいる`).not.toMatch(
        /@cardenelabs\/dragon\/(?!(?:fonts|light|capture|embed|header|site)["'`])|packages\/dragon\/src(?!\/blocks\/(?:[^/"'`\s]+\/gallery\/|gallery["'`]))/u,
      );
      // 既定の入口を 1 か所でも読むと、全ての種類の部品が頁に入る (型だけの読み込みは消えるので数えない)
      expect(text, `${path} が既定の入口から部品を読んでいる`).not.toMatch(/^import (?!type )[^;]*from\s+["']@cardenelabs\/dragon["']/mu);
      if (/\b(mountDiagram|renderDiagram)\b/u.test(text)) {
        // 使い方の頁の本文は、読者に既定の入口の書き方を見せる。実際に読む形は上の検査が既定の入口を止める
        expect(text, `${path} が描く部品を @cardenelabs/dragon から読んでいない`).toMatch(/from\s+["']@cardenelabs\/dragon(?:\/light)?["']/u);
      }
    }
  });


  it("page-routes-have-html-copies", () => {
    // Pages は無い path に 404 で答えるので、画面の経路ごとに頁の写しを `.html` で置いて 200 で答えさせる (#3157)。
    // 下にも経路を持つ経路 (カタログ) は、Pages が dir の側を選んだ時のために dir の `index.html` も置く
    const routes = screenRoutes();
    const parents = routes.filter((route) => routes.some((other) => other.startsWith(`${route}/`)));
    const want = [...routes.map((route) => `${route}.html`), ...parents.map((route) => `${route}/index.html`)].sort();
    const dir = builtDir();
    // 見本の頁のscriptの1行の置き方が開く頁 (`script/demo.html`、#3701) とstandaloneの見本 (`standalone/demo.html`、#4100) は、見本帳の頁の写しではなく入口を読む別の頁なので数えない
    const copies = (readdirSync(dir, { recursive: true }) as string[])
      .filter((path) => path.endsWith(".html") && path !== "index.html" && path !== "404.html" && path !== "script/demo.html" && path !== "standalone/demo.html")
      .sort();
    expect(copies, "build した頁の経路の写しが、経路の表とカタログの分類と部品の表から導いた一覧と違う").toEqual(want);
    const index = readFileSync(join(dir, "index.html"), "utf8");
    for (const copy of copies) expect(readFileSync(join(dir, copy), "utf8") === index, `${copy} が index.html の写しでない`).toBe(true);
  });

  it("csp-script-self-only", () => {
    const html = readFileSync(join(builtDir(), "index.html"), "utf8");
    const meta = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]*)"/u);
    expect(meta, "配る頁に CSP の meta が無い").not.toBeNull();
    // build は属性の中の引用符を文字の参照 (`&#39;`) で書く
    const content = (meta?.[1] ?? "").replaceAll("&#39;", "'").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
    const directives = Object.fromEntries(
      content
        .split(";")
        .map((x) => x.trim().split(/\s+/u))
        .filter((x) => x[0])
        .map(([name, ...values]) => [name, values]),
    );
    expect(directives["script-src"], "script を自分の置き場だけにしていない").toEqual(["'self'"]);
    const inline = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gu)].filter(
      ([, attrs, body]) => !/\bsrc=/u.test(attrs ?? "") || (body ?? "").trim() !== "",
    );
    expect(inline.map(([tag]) => tag), "配る頁に inline の script がある").toEqual([]);
  });

  it("site-setup-skips-without-pages", async () => {
    // build した頁の中身を読む検査の file を含まない回は、準備の段が見本帳を build しない (#3381)
    const { default: setup } = await import("./site-setup");
    const provided: Record<string, unknown> = {};
    const project = {
      vitest: {
        filenamePattern: [],
        // 分けた実行 (`--shard`) でない回。準備の段は `config.shard` を見て一覧を絞るかを決める (#3946)
        config: {},
        getRelevantTestSpecifications: () => Promise.resolve([{ moduleId: join(process.cwd(), "packages/dragon/test/test-limits.test.ts") }]),
      },
      provide: (key: string, value: unknown) => {
        provided[key] = value;
      },
    };
    const teardown = await setup(project as unknown as Parameters<typeof setup>[0]);
    try {
      expect(provided.dragonSites, "build した頁を読まない回に build した").toEqual({});
    } finally {
      teardown();
    }
  });
});
