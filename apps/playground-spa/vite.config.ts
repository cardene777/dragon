import { readFileSync } from "node:fs";
import path from "node:path";

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

import { DEV_PORT, PREVIEW_PORT } from "./ports";
import { createCspMetaPlugin } from "./vite-csp";
import { createDevDistFreshnessPlugin } from "./vite-dev-dist-freshness";
import { createPipeLayoutsPlugin } from "./vite-pipe-layouts";
import { createScriptDemoPlugin } from "./vite-script-demo";
import { createSiteFontPlugin } from "./vite-site-font";

/**
 * 記法の版。 画面の札に出す (#1320)。
 *
 * 手で書くと版を上げた時に追随せず、実際に 3 版分古いまま残っていた (`v0.7` に対して
 * package は `0.10.0`)。 `package.json` を唯一の出どころにする。
 *
 * 差し込みにするのは、`package.json` を client から import すると依存の一覧ごと束に
 * 乗るため。 出したいのは版の文字列 1 つだけ。
 */
const 記法の版 = (
  JSON.parse(
    readFileSync(path.resolve(__dirname, "../../packages/dragon/package.json"), "utf8"),
  ) as { version?: string }
).version;
if (typeof 記法の版 !== "string" || 記法の版 === "") {
  throw new Error("packages/dragon/package.json から version を読めない");
}

// GitHub Pages 配信 = https://cardene777.github.io/dragon/ の subpath 前提で
// `base: "/dragon/"` を production (build + preview) 時に適用。 dev server (mode=development) は `/` で serve。
// mode 判定で vite preview も /dragon/ 配信となり、 deploy 前の local production 検証経路が成立する。
// custom domain 使用時は env `GH_PAGES_BASE=/` で override 可 (CNAME で root 配信)。
export default defineConfig(({ command, mode }) => ({
  base:
    command === "build" || mode === "production"
      ? (process.env.GH_PAGES_BASE ?? "/dragon/")
      : "/",
  define: {
    // 画面から `__DRAGON_VERSION__` で読む (#1320)
    __DRAGON_VERSION__: JSON.stringify(記法の版),
  },
  plugins: [
    // Vitest は repo root の `vitest.config.ts` を読み、この Vite 設定と起動時 plugin は読まない。
    createDevDistFreshnessPlugin(),
    createSiteFontPlugin(),
    react(),
    tailwindcss(),
    // 公開 site が読み込んでよい場所を絞る (#2956)。 build の時だけ当たる
    createCspMetaPlugin(),
    // 組み込みの見本の頁のscriptの1行の置き方が読む入口を写す (#3701)
    createScriptDemoPlugin(),
    // 頁の配管の図の並べ方を build の時に組んで収める (#3748)。build の時だけ当たる
    createPipeLayoutsPlugin(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@cardenelabs/dragon/light": path.resolve(
        __dirname,
        "../../packages/dragon/dist/light/browser.js",
      ),
      // Vite needs the original CSS imports so it can emit the hand font's unicode slices.
      "@cardenelabs/dragon/fonts": path.resolve(
        __dirname,
        "../../packages/dragon/src/load-fonts.ts",
      ),
    },
  },
  server: {
    port: DEV_PORT,
    strictPort: true,
  },
  // **開発 server と別の port にする** (#1326)。 同じにすると本番 build の検査を回すたびに
  // 開発 server を落とすことになり、実際には誰も立てないまま 22 件が落ち続けていた
  preview: {
    port: PREVIEW_PORT,
    strictPort: true,
  },
  build: {
    outDir: "dist",
    sourcemap: false,
    target: "es2022",
  },
  /**
   * 開発 server が依存を束ね直す時の変換先 (#1535)。
   *
   * **`build.target` は届かない**。 build は rollup が束ね、開発 server は esbuild が別に
   * 束ね直すので、変換先も別に決まる。 書かないと vite の既定 (`chrome87` / `es2020` 等) が
   * 効き、esbuild 0.28 以降で分割代入を変換できずに落ちる (実測で 1055 件)。
   *
   * `build.target` と同じ `es2022` にする = 開発と本番で同じ構文の範囲を見る。
   * 別の値にすると、開発で通った構文が本番で落ちる (または逆) 形が生まれる。
   */
  optimizeDeps: {
    esbuildOptions: {
      target: "es2022",
    },
  },
}));
