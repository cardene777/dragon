import { cpSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "tsup";
import { srcFingerprint } from "./scripts/src-fingerprint.mjs";
import type { UserBlock } from "./src/user-blocks";
import { readBlocks } from "./src/user-blocks-read";
// 共有の定義は Tabler の絵柄を持てる (#3489)。読む前に絵柄集の表を登録する。表は build が tsup の前に書き出す (`scripts/build-tabler.mjs`)
import "./src/blocks/icon/sets-all";

/** 字の package の入れた版。script の1行の入口が jsDelivr から同じ版の字の CSS を読む (#3343) */
const fontVersion = (name: string): string =>
  (JSON.parse(readFileSync(new URL(`./node_modules/@fontsource-variable/${name}/package.json`, import.meta.url), "utf8")) as { version: string }).version;
const FONT_VERSIONS = { "noto-sans-jp": fontVersion("noto-sans-jp"), "jetbrains-mono": fontVersion("jetbrains-mono") };
/** package の版。script の1行の入口の案内役が、同じ版の場所から本体を読む (#3375) */
const VERSION = (
  JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as {
    version: string;
  }
).version;

/**
 * 共有のブロック集 (#3455)。`blocks/` の 1 定義 1 file を読み、読んだ定義を本体に埋める (`__DRAGON_SHARED_BLOCKS__`)。
 * 読めない file、定義を 1 つだけ持たない file、file の名前とブロックの名前が違う file が在れば build を止める。
 * file の名前を名前に揃えると、同じ名前の定義が 2 つの file に分かれない
 */
function sharedBlocks(): UserBlock[] {
  const dir = new URL("./blocks/", import.meta.url);
  return readdirSync(dir)
    .filter((file) => file.endsWith(".dragon"))
    .sort()
    .map((file) => {
      const read = readBlocks(readFileSync(new URL(file, dir), "utf8"), { lang: "en" });
      if (!read.ok) throw new Error(`blocks/${file}: ${read.errors.map((e) => `${e.line}:${e.column} ${e.message}`).join(" / ")}`);
      const [block, ...rest] = read.blocks.blocks;
      if (block === undefined || rest.length > 0) throw new Error(`blocks/${file}: write exactly one block definition in a file`);
      if (block.name !== `+${file.slice(0, -".dragon".length)}`) throw new Error(`blocks/${file}: name the file after its block (${block.name})`);
      return block;
    });
}
/**
 * 本体を束ねる全ての設定に渡す。定義を引く処理 (`user-blocks.ts`) がどの入口にも入るため。
 * Tabler の絵柄を持つ共有のブロックの名前も入れ、軽い入口が絵柄集の表を読むかを最初に読む束で決める (#3489)。
 * `src` の指紋も入れる。収めた配管の図の並べ方の鍵に入り、組んだ code と描く code が違う時に収めた並べ方を使わせない (#3748)
 */
const SHARED = sharedBlocks();
const SHARED_BLOCKS = {
  __DRAGON_SHARED_BLOCKS__: JSON.stringify(SHARED),
  __DRAGON_SHARED_TABLER__: JSON.stringify(SHARED.flatMap((b) => (b.icon?.startsWith("tabler:") ? [b.name] : []))),
  __DRAGON_SRC_FINGERPRINT__: JSON.stringify(srcFingerprint(fileURLToPath(new URL("./src/", import.meta.url)))),
};

/**
 * script の1行の入口の帯がエクスポートで読む書き出す部品 (#3699)。npm の帯と同じく隣の `capture.js` を後から読む。
 * npm の `dist/capture.js` は動画の道具 (gifenc、mediabunny) を束ねずに読むので jsDelivr の置き場からは読めず、入口の置き場に
 * 依存ごと束ねた `dist/cdn/capture.js` を置く。本体と同じ設定で束ねると、書き出す部品が読む記法の読み方と再生の部品が本体から
 * 最初に読む別の file へ分かれるので、別の設定で 1 file に束ねる
 */
const CAPTURE_BESIDE = {
  name: "dragon-capture-beside",
  setup(build: {
    onResolve(
      options: { filter: RegExp },
      resolve: () => { path: string; external: boolean },
    ): void;
  }) {
    // esbuild は filter を Go の正規表現で読み、u の印を受けない
    build.onResolve({ filter: /^\.\/capture\.js$/ }, () => ({ path: "./capture.js", external: true }));
  },
};
/**
 * 軽い入口が出すHTMLの形の変換 (#4109) を、入口のfileに束ねず隣の `html-form.js` (CommonJSは `html-form.cjs`) に置く。
 * 見本帳を束ねる道具は1つのfileを1つの塊に入れるので、入口に束ねると変換を使わない最初の頁まで変換を読み、最初に読む量の上限を超える。
 * 隣のfileにすると、変換を使う図の頁と使い方の頁の後から読む塊にだけ入る。tsupはCommonJSのbuildにもesbuildの `format` を
 * `esm` で渡すので、書き出すfileの拡張子で見分ける
 */
const HTML_FORM_BESIDE = {
  name: "dragon-html-form-beside",
  setup(build: {
    initialOptions: { format?: string; outExtension?: Record<string, string> };
    onResolve(options: { filter: RegExp }, resolve: (args: { importer: string }) => { path: string; external: boolean } | undefined): void;
  }) {
    build.onResolve({ filter: /^\.\/html-form\/convert$/ }, (args) => {
      if (!args.importer.endsWith("/src/light-browser.ts")) return;
      const format =
        build.initialOptions.outExtension?.[".js"] === ".cjs" ? "cjs" : build.initialOptions.format;
      if (format === "esm") return { path: "./html-form.js", external: true };
      if (format === "cjs") return { path: "./html-form.cjs", external: true };
    });
  },
};
/**
 * `dragon embed` が頁に埋める script に、絵柄集の表 (`src/blocks/icon/sets-all.ts`、約 1.1MB) を束ねない (#3493、#3792)。
 * 埋めた頁は、図が使う絵柄だけを頁に収めて登録する (`page-icons.ts`)。帯の HTML の書き出しが頁を組む処理 (`export/page.ts`) は、
 * 描く部品の入口 (`render/svg.ts`) を通って表を読む行を持つので、埋める script を束ねる時だけ、その行が読む file を空の module に替える
 */
const PAGE_ICONS_ONLY = {
  name: "dragon-page-icons-only",
  setup(build: {
    onResolve(options: { filter: RegExp }, resolve: () => { path: string; namespace: string }): void;
    onLoad(options: { filter: RegExp; namespace: string }, load: () => { contents: string; loader: "js" }): void;
  }) {
    // esbuild は filter を Go の正規表現で読み、u の印を受けない
    build.onResolve({ filter: /(^|\/)sets-all$/ }, () => ({ path: "sets-all", namespace: "dragon-no-icon-table" }));
    build.onLoad({ filter: /.*/, namespace: "dragon-no-icon-table" }, () => ({ contents: "", loader: "js" }));
  },
};
/**
 * HTML に書き出す時に頁へ埋める再生の script の置き場。書き出す部品の file から見た場所 (#3699)。
 * npm の入口の書き出す部品 (`dist/capture.js`) は隣に、script の1行の入口が束ねた書き出す部品 (`dist/cdn/`) は1つ上に在る
 */
const PLAYER_BESIDE = { __DRAGON_PLAYER_SCRIPT__: JSON.stringify("./player.global.js") };
const PLAYER_ABOVE = { __DRAGON_PLAYER_SCRIPT__: JSON.stringify("../player.global.js") };

// The two browser entrances and capture share one copy of the generated shards.
// Keep the imports lazy even in capture, which is built without splitting.
const logosBeside = (base: "." | "..") => ({
  name: "dragon-logo-assets",
  setup(build: {
    onResolve(
      options: { filter: RegExp },
      resolve: (args: {
        importer: string;
        path: string;
      }) => { path: string; external: true } | undefined,
    ): void;
  }) {
    build.onResolve({ filter: /^\.\/logos\/[0-9]{2,3}\.js$/ }, (args) => {
      if (args.importer.endsWith("/src/export/info-logo-loaders.js")) {
        return { path: base + args.path.slice(1), external: true };
      }
    });
  },
});

export default defineConfig([
  {
    // 字を読み込む入口 (fonts) は CSS を読むだけなので型を出さない。
    // 書き出し (export) と命令 (cli) は node で動き、画面なしのブラウザを動かす。原本の file を移す入口 (node) も node で動く。
    // ブラウザで描いた図を画像にする入口 (capture) は頁で動き、詰める道具 (gifenc、mediabunny) を束ねずに読む (#3644)
    entry: {
      index: "src/index.ts",
      fonts: "src/load-fonts.ts",
      site: "src/site.ts",
      export: "src/export/index.ts",
      node: "src/node.ts",
      cli: "src/cli.ts",
      capture: "src/capture/index.ts",
    },
    format: ["esm", "cjs"],
    loader: { ".woff2": "file" },
    dts: {
      resolve: true,
      entry: {
        index: "src/index.ts",
        site: "src/site.ts",
        export: "src/export/index.ts",
        node: "src/node.ts",
        capture: "src/capture/index.ts",
      },
      compilerOptions: { composite: false },
    },
    splitting: false,
    sourcemap: true,
    // 設定は同時に走るので、ほかの設定が書いた物 (頁の script、軽い入口、script の1行の入口、埋める script) を消さない
    clean: [
      "!frame.*",
      "!player.global.js",
      "!light/**",
      "!cdn/**",
      "!offline.global.js",
      "!standalone/**",
      "!logos/**",
    ],
    shims: true,
    esbuildOptions(options, { format }) {
      // CommonJS needs the import.meta.url shim. ESM already has import.meta.url, and
      // tsup's Node ESM shim leaves bare path/url imports in browser entry points.
      if (format === "esm") {
        options.inject = options.inject?.filter((file) => !/[\\/]esm_shims\.js$/u.test(file));
      }
    },
    treeshake: true,
    // 字の package は束ねず、頁を束ねる道具に CSS と字の file を運ばせる
    external: [
      "@fontsource-variable/noto-sans-jp",
      "@fontsource-variable/jetbrains-mono",
      "@cardenelabs/dragon",
      "./capture.js",
    ],
    // 命令の `dragon --version` は package の版を出す (#3455)
    define: { ...SHARED_BLOCKS, ...PLAYER_BESIDE, __DRAGON_VERSION__: JSON.stringify(VERSION) },
    esbuildPlugins: [logosBeside(".")],
    onSuccess: () => {
      cpSync(new URL("./src/export/logos/", import.meta.url), "dist/logos", { recursive: true });
      return Promise.resolve();
    },
    outDir: "dist",
    target: "es2022",
  },
  {
    // 軽い入口 (#3248)。種類の部品を種類ごとの塊に分ける。塊と入口が同じ登録簿を読むよう、共有の部品も塊にする。
    // 塊の名前は版ごとに替わるので、前の build の塊が残らないよう自分の置き場だけを消す
    entry: {
      index: "src/light.ts",
      browser: "src/light-browser.ts",
      "html-form": "src/html-form/convert.ts",
    },
    format: ["esm", "cjs"],
    dts: { resolve: true, entry: { index: "src/light.ts" }, compilerOptions: { composite: false } },
    splitting: true,
    sourcemap: true,
    clean: true,
    shims: true,
    define: { ...SHARED_BLOCKS, __DRAGON_VERSION__: JSON.stringify(VERSION) },
    esbuildPlugins: [HTML_FORM_BESIDE, logosBeside("..")],
    outDir: "dist/light",
    target: "es2022",
  },
  {
    // HTML に書き出す頁へ埋める script。依存ごと 1 file に束ね、`DragonPlayer.mountDiagram` として頁に置く
    entry: { player: "src/player-global.ts" },
    format: ["iife"],
    globalName: "DragonPlayer",
    platform: "browser",
    noExternal: [/.*/],
    minify: true,
    sourcemap: false,
    clean: false,
    dts: false,
    define: SHARED_BLOCKS,
    outDir: "dist",
    target: "es2022",
  },
  {
    // script の1行の入口 (#3343)。頁が jsDelivr から ES module として読む。依存ごと束ね、種類の部品は軽い入口と同じく塊に分けて後から読む。
    // 塊の名前は版ごとに替わるので、自分の置き場を消す。案内役の設定が同時に書く dragon.js は消さない。
    // source map は塊がどの種類の部品を持つかを検査が読むのに使う
    entry: { "dragon-main": "src/script.ts" },
    format: ["esm"],
    platform: "browser",
    splitting: true,
    noExternal: [/.*/],
    minify: true,
    sourcemap: true,
    clean: ["!dragon.js", "!dragon.js.map", "!capture.js"],
    dts: false,
    define: { ...SHARED_BLOCKS, __DRAGON_FONT_VERSIONS__: JSON.stringify(FONT_VERSIONS) },
    esbuildPlugins: [
      CAPTURE_BESIDE,
      logosBeside(".."),
      {
        name: "dragon-cdn-artwork",
        setup(build) {
          build.onResolve({ filter: /^\.\/(icons|figure-extras)$/ }, ({ path, importer }) => {
            if (path === "./icons" && importer.endsWith("/src/blocks/icon/draw.ts"))
              return {
                path: fileURLToPath(new URL("./src/blocks/icon/cdn-icons.ts", import.meta.url)),
              };
            if (path === "./figure-extras" && importer.endsWith("/src/render/draw.ts"))
              return {
                path: fileURLToPath(new URL("./src/render/cdn-figure-extras.ts", import.meta.url)),
              };
          });
        },
      },
    ],
    outDir: "dist/cdn",
    target: "es2022",
  },
  {
    // 頁が読む script の1行の入口の案内役 (#3375)。同じ版の場所から本体 dragon-main を読む。
    // 本体と同じ設定で束ねると、esbuild が本体と分け合う部品 (値が object の define も) を塊に分け、案内役がそれを範囲の場所から読む。
    // 分け合う物が出ないよう、別の設定で 1 file に束ねる
    entry: { dragon: "src/script-loader.ts" },
    format: ["esm"],
    platform: "browser",
    splitting: false,
    minify: true,
    sourcemap: true,
    clean: false,
    dts: false,
    define: { __DRAGON_VERSION__: JSON.stringify(VERSION) },
    outDir: "dist/cdn",
    target: "es2022",
  },
  {
    // script の1行の入口の帯が後から読む書き出す部品 (#3699)。動画の道具ごと 1 file に束ねる
    entry: { capture: "src/capture/index.ts" },
    format: ["esm"],
    platform: "browser",
    splitting: false,
    noExternal: [/.*/],
    minify: true,
    sourcemap: false,
    clean: false,
    dts: false,
    define: { ...SHARED_BLOCKS, ...PLAYER_ABOVE },
    esbuildPlugins: [logosBeside("..")],
    outDir: "dist/cdn",
    target: "es2022",
  },
  {
    // `dragon embed` が頁に埋める script (#3343)。外を読めない頁で動くよう、全ての種類の部品を 1 file に束ねる。
    // 帯で書き出した HTML の頁はこの script を再生の script として埋め、`DragonPlayer.mountDiagram` で図を置く (#3792)
    entry: { offline: "src/script-offline.ts" },
    format: ["iife"],
    globalName: "DragonPlayer",
    platform: "browser",
    noExternal: [/.*/],
    minify: true,
    sourcemap: false,
    clean: false,
    dts: false,
    define: SHARED_BLOCKS,
    esbuildPlugins: [PAGE_ICONS_ONLY],
    outDir: "dist",
    target: "es2022",
  },
  {
    // npm package と Release の folder に置く、通信しない classic script。`dragon embed` と同じ入口を別名で束ねる
    entry: { dragon: "src/script-standalone.ts" },
    format: ["iife"],
    globalName: "DragonPlayer",
    platform: "browser",
    noExternal: [/.*/],
    minify: true,
    sourcemap: false,
    outExtension: () => ({ js: ".js" }),
    clean: false,
    dts: false,
    define: SHARED_BLOCKS,
    esbuildPlugins: [PAGE_ICONS_ONLY],
    outDir: "dist/standalone",
    target: "es2022",
  },
  {
    // standalone が任意で後から読む Tabler の絵柄表。表は本体へ重ねず、この classic script だけに持たせる
    entry: { "dragon-icons": "src/script-icons.ts" },
    format: ["iife"],
    globalName: "DragonIcons",
    platform: "browser",
    noExternal: [/.*/],
    minify: true,
    sourcemap: false,
    outExtension: () => ({ js: ".js" }),
    clean: false,
    dts: false,
    define: SHARED_BLOCKS,
    outDir: "dist/standalone",
    target: "es2022",
  },
]);
