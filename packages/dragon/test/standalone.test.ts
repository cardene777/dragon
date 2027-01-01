/**
 * `dist/standalone` を頁の隣へ置くだけで、通信せずに全ての図を描く入口 (#4099)。
 *
 * 大きい仕事 (頁を開く、書き出す、zip を作る) は読み込む段で 1 回だけ済ませる。
 * 機能を作る前は `dist/standalone/dragon.js` が無い判定で各件が落ち、読み込む段では落とさない。
 */
import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { Page } from "playwright-core";
import * as dragon from "@cardenelabs/dragon";
import { afterAll, describe, expect, it } from "vitest";

import { atLoad } from "./at-load";
// 既定の入口で全ての種類を描くので、全ての種類を読む助けの file に型だけでつなぐ。
import type {} from "./all-kinds";
import { fileChromium } from "./page-needs";
import { ACTION_LIMIT_MS, within } from "./page-wait";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const REPO = join(ROOT, "..", "..");
const STANDALONE = join(ROOT, "dist", "standalone");
const TEMP = mkdtempSync(join(tmpdir(), "dragon-standalone-"));
const PLACE = join(TEMP, "place");
const SEQUENCE =
  "sequence ログイン\n\nbox browser as ブラウザ\nbox app as アプリ\n\nstep 押す\n  say ログインを押す。\n  browser -> app: GET /login\n";
const ARCHITECTURE =
  "architecture 橋\n\nbox eth as Ethereum\nbox cc as 橋 [icon: tabler:building-bridge-2]\n\nstep 送る\n  say Ethereum が橋へ送る。\n  eth -> cc: 送る\n";

/** HTML の記法の時系列図。`dg-` の形と記法の形を同じ頁で描く。 */
const HTML_FORM = [
  '<dg-sequence title="ログイン">',
  '  <dg-box id="browser">ブラウザ</dg-box>',
  '  <dg-box id="app">アプリ</dg-box>',
  '  <dg-step title="押す">',
  "    <dg-body>ログインを押す。</dg-body>",
  '    <dg-edge from="browser" to="app">GET /login</dg-edge>',
  "  </dg-step>",
  "</dg-sequence>",
].join("\n");

/** 記法を HTML の字として置く。 */
const escape = (text: string): string => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const built = (): boolean => existsSync(join(STANDALONE, "dragon.js"));
const outside = (url: string): boolean => !/^(file|data|blob):/u.test(url);

/** 帯の shadow root を含め、描いた再生の部品を数える。 */
const playersOf = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const count = (root: ParentNode): number =>
      [...root.querySelectorAll<HTMLElement>('[data-dragon="player"]')].filter(
        (player) => player.querySelector("svg") !== null,
      ).length +
      [...root.querySelectorAll<HTMLElement>(".dragon-frame")].reduce(
        (sum, frame) => sum + (frame.shadowRoot ? count(frame.shadowRoot) : 0),
        0,
      );
    return count(document);
  });

/** 頁に在る図が指定した数まで描かれるのを待つ。帯の shadow root も数える。 */
const playersDrawn = (expected: number): boolean => {
  const count = (root: ParentNode): number =>
    [...root.querySelectorAll<HTMLElement>('[data-dragon="player"]')].filter(
      (player) => player.querySelector("svg") !== null,
    ).length +
    [...root.querySelectorAll<HTMLElement>(".dragon-frame")].reduce(
      (sum, frame) => sum + (frame.shadowRoot ? count(frame.shadowRoot) : 0),
      0,
    );
  return count(document) >= expected;
};

/** 既定の Node の入口で描いた、石の橋の Tabler の path。 */
function bridgeGlyph(): string | undefined {
  const entry = dragon as unknown as {
    parseNotation(text: string): { ok: boolean; diagram?: unknown };
    renderDiagram(diagram: unknown): { svg: string };
  };
  const parsed = entry.parseNotation(ARCHITECTURE);
  return parsed.ok
    ? /<path class="dg-gl" [^>]*\bd="([^"]*)"/u.exec(entry.renderDiagram(parsed.diagram).svg)?.[1]
    : undefined;
}

interface Seen {
  players: number;
  errors: string[];
  outside: string[];
  fontLoaded: boolean;
  fontFiles: string[];
  stylesheetLinks: number;
  iconPaths: string[];
}

/** file の頁を開き、HTTP(S) を止めて見た結果。 */
async function openFile(file: string, expected: number, withFonts = true): Promise<Seen> {
  const context = await (
    await fileChromium()
  ).newContext({ viewport: { width: 960, height: 720 } });
  context.setDefaultTimeout(ACTION_LIMIT_MS);
  const errors: string[] = [];
  const requests: string[] = [];
  try {
    await context.route(/^https?:/u, async (route) => route.abort());
    const page = await context.newPage();
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => requests.push(request.url()));
    await page.goto(pathToFileURL(file).href);
    await page
      .waitForFunction(playersDrawn, expected, { timeout: ACTION_LIMIT_MS })
      .catch(() => undefined);
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    if (withFonts)
      await page
        .waitForFunction(
          () =>
            [...document.fonts].some(
              (face) => face.family.includes("Yusei Magic") && face.status === "loaded",
            ),
          undefined,
          { timeout: ACTION_LIMIT_MS },
        )
        .catch(() => undefined);
    const fontLoaded = await page.evaluate(() =>
      [...document.fonts].some(
        (face) => face.family.includes("Yusei Magic") && face.status === "loaded",
      ),
    );
    const iconPaths = await page.evaluate(() =>
      [...document.querySelectorAll("svg path")].map((path) => path.getAttribute("d") ?? ""),
    );
    return {
      players: await playersOf(page),
      errors,
      outside: requests.filter(outside),
      fontLoaded,
      fontFiles: requests.filter((url) => /^file:.*\/standalone\/fonts\/.*\.woff2$/u.test(url)),
      stylesheetLinks: await page.locator('link[rel~="stylesheet"][href$="/dragon.css"]').count(),
      iconPaths,
    };
  } finally {
    await context.close();
  }
}

/** 配った folder の file を再帰で読む。 */
function filesUnder(dir: string, prefix = ""): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const next = join(dir, entry.name);
    const name = join(prefix, entry.name);
    return entry.isDirectory() ? filesUnder(next, name) : [name];
  });
}

/** 入口を置いた頁を作る。 */
function writePage(
  name: string,
  body: string,
  extra = "",
  lang = "ja",
  script = "standalone/dragon.js",
): string {
  const file = join(PLACE, name);
  writeFileSync(
    file,
    `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><script src="${script}"></script>${extra}</head><body>${body}</body></html>`,
  );
  return file;
}

const COPIED = await atLoad("standalone の folder を頁の隣へ写す", () => {
  if (!built()) return false;
  cpSync(STANDALONE, join(PLACE, "standalone"), { recursive: true });
  return true;
});

const FILE_PAGE = await atLoad("standalone の HTML と記法の頁を file で開く", async () => {
  if (!COPIED.get()) return undefined;
  return openFile(
    writePage("both.html", `${HTML_FORM}<pre class="dragon">${escape(SEQUENCE)}</pre>`),
    2,
  );
});

const NO_CSS_PAGE = await atLoad("CSS を配らずに、standalone の頁を file で開く", async () => {
  if (!COPIED.get()) return undefined;
  const bare = join(PLACE, "without-css");
  mkdirSync(bare);
  cpSync(join(STANDALONE, "dragon.js"), join(bare, "dragon.js"));
  const html = writePage(
    "without-css/both.html",
    `${HTML_FORM}<pre class="dragon">${escape(SEQUENCE)}</pre>`,
    "",
    "ja",
    "dragon.js",
  );
  return openFile(html, 2, false);
});

const CSS_PAGE = await atLoad("standalone の CSS を置いた頁を file で開く", async () => {
  if (!COPIED.get()) return undefined;
  return openFile(
    writePage(
      "fonts.html",
      `<pre class="dragon">${escape(SEQUENCE)}</pre>`,
      '<link rel="stylesheet" href="standalone/dragon.css">',
    ),
    1,
  );
});

const ICON_PAGE = await atLoad(
  "standalone の icon の script を置いた頁を file で開く",
  async () => {
    if (!COPIED.get()) return undefined;
    const file = writePage(
      "icons.html",
      `<pre class="dragon">${escape(ARCHITECTURE)}</pre>`,
      '<script src="standalone/dragon-icons.js"></script>',
    );
    return openFile(file, 1);
  },
);

const HTTP_EXPORT = await atLoad(
  "HTTP の standalone 頁から HTML を書き出して file で開く",
  async () => {
    if (!COPIED.get()) return undefined;
    const context = await (await fileChromium()).newContext({ acceptDownloads: true });
    context.setDefaultTimeout(ACTION_LIMIT_MS);
    const requests: string[] = [];
    try {
      await context.route("**/*", async (route) => {
        const url = route.request().url();
        requests.push(url);
        if (!url.startsWith("http://localhost/")) return route.abort();
        const requested = join(PLACE, url.slice("http://localhost/".length) || "index.html");
        if (!existsSync(requested)) return route.fulfill({ status: 404, body: "" });
        return route.fulfill({ path: requested });
      });
      writePage("index.html", `<pre class="dragon" data-header>${escape(SEQUENCE)}</pre>`);
      const page = await context.newPage();
      await page.goto("http://localhost/");
      await page
        .waitForFunction(
          () =>
            (document
              .querySelector(".dragon-frame")
              ?.shadowRoot?.querySelector('[data-dragon="player"] svg') ?? null) !== null ||
            document.querySelector('[data-dragon="player"] svg') !== null,
          undefined,
          { timeout: ACTION_LIMIT_MS },
        )
        .catch(() => undefined);
      await page
        .locator('.dg-header-actions > [data-action="export"] > button')
        .click()
        .catch(() => undefined);
      const download = page.waitForEvent("download", { timeout: ACTION_LIMIT_MS });
      download.catch(() => undefined);
      await page
        .locator('[data-menu="export"] [data-format="html"]')
        .click()
        .catch(() => undefined);
      const saved = await within(
        download.then(async (item) => readFileSync((await item.path()) ?? "", "utf8")),
        ACTION_LIMIT_MS,
        "HTML のエクスポートを受け取る",
      ).catch(() => "");
      const output = join(PLACE, "exported.html");
      if (saved) writeFileSync(output, saved);
      return {
        saved,
        requests: requests.filter((url) => !url.startsWith("http://localhost/")),
        opened: saved ? await openFile(output, 1) : undefined,
      };
    } finally {
      await context.close();
    }
  },
);

const FILE_MENU = await atLoad("file の standalone 頁で HTML のエクスポートを開く", async () => {
  if (!COPIED.get()) return undefined;
  const read = async (lang: string) => {
    const file = writePage(
      `menu-${lang}.html`,
      `<pre class="dragon" data-header>${escape(SEQUENCE)}</pre>`,
      "",
      lang,
    );
    const context = await (await fileChromium()).newContext();
    try {
      const page = await context.newPage();
      await page.goto(pathToFileURL(file).href);
      await page
        .waitForFunction(
          () =>
            (document
              .querySelector(".dragon-frame")
              ?.shadowRoot?.querySelector('[data-dragon="player"] svg') ?? null) !== null ||
            document.querySelector('[data-dragon="player"] svg') !== null,
          undefined,
          { timeout: ACTION_LIMIT_MS },
        )
        .catch(() => undefined);
      await page
        .locator('.dg-header-actions > [data-action="export"] > button')
        .click()
        .catch(() => undefined);
      await page
        .waitForFunction(
          () =>
            (document
              .querySelector(".dragon-frame")
              ?.shadowRoot?.querySelector('[data-format="html"]') ?? null) !== null,
          undefined,
          { timeout: ACTION_LIMIT_MS },
        )
        .catch(() => undefined);
      return await page.evaluate(() => {
        const root = document.querySelector(".dragon-frame")?.shadowRoot;
        const html = root?.querySelector<HTMLElement>('[data-format="html"]');
        const others = ["png", "svg", "gif", "mp4", "dragon", "json"].map((format) => {
          const item = root?.querySelector<HTMLElement>(`[data-format="${format}"]`);
          return (
            item?.matches(":disabled") === true || item?.getAttribute("aria-disabled") === "true"
          );
        });
        return {
          disabled:
            html?.matches(":disabled") === true || html?.getAttribute("aria-disabled") === "true",
          reason: `${html?.getAttribute("title") ?? ""} ${root?.querySelector('[data-menu="export"]')?.textContent ?? ""}`,
          others,
        };
      });
    } finally {
      await context.close();
    }
  };
  return { ja: await read("ja"), en: await read("en") };
});

const ZIP = await atLoad("standalone の zip を作る", () => {
  if (!built()) return { exists: false, entries: [] as string[] };
  execFileSync("node", ["scripts/standalone-zip.mjs", "0.0.0-test", TEMP], { cwd: REPO });
  const file = join(TEMP, "dragon-standalone-0.0.0-test.zip");
  return {
    exists: existsSync(file),
    entries: existsSync(file)
      ? execFileSync("unzip", ["-Z1", file], { encoding: "utf8" })
          .trim()
          .split("\n")
          .filter((entry) => entry !== "" && !entry.endsWith("/"))
      : [],
  };
});

afterAll(() => rmSync(TEMP, { recursive: true, force: true }));

describe("置くだけで描くscript (#4099)", () => {
  it("standalone-folder-holds-four-parts", () => {
    expect(built(), "dist/standalone/dragon.js が無い").toBe(true);
    expect(existsSync(join(STANDALONE, "dragon.css")), "dist/standalone/dragon.css が無い").toBe(
      true,
    );
    expect(
      existsSync(join(STANDALONE, "dragon-icons.js")),
      "dist/standalone/dragon-icons.js が無い",
    ).toBe(true);
    expect(existsSync(join(STANDALONE, "fonts")), "dist/standalone/fonts が無い").toBe(true);
    const css = readFileSync(join(STANDALONE, "dragon.css"), "utf8");
    const urls = [...css.matchAll(/url\(["']?([^"')]+)["']?\)/gu)].map((match) => match[1] ?? "");
    expect(css, "dragon.css に Noto Sans JP Variable の宣言が無い").toContain(
      "Noto Sans JP Variable",
    );
    expect(css, "dragon.css に JetBrains Mono Variable の宣言が無い").toContain(
      "JetBrains Mono Variable",
    );
    expect(css).toContain("Yusei Magic");
    expect(
      urls.every(
        (url) =>
          url.startsWith("fonts/") && !/^[a-z]+:/iu.test(url) && existsSync(join(STANDALONE, url)),
      ),
      "dragon.css の font の URL が相対の fonts/ file ではない",
    ).toBe(true);
  });

  it("standalone-draws-both-forms-from-file", () => {
    expect(built(), "dist/standalone/dragon.js が無い").toBe(true);
    const seen = FILE_PAGE.get();
    expect(seen?.players, "file の頁で HTML の形と記法の形の図を2つ描かなかった").toBe(2);
    expect(seen?.errors, "file の頁で起きた JavaScript の誤り").toEqual([]);
    expect(seen?.outside, "file の頁が file: data: blob: 以外へ通信した").toEqual([]);
  });

  it("standalone-loads-as-classic-script", () => {
    expect(built(), "dist/standalone/dragon.js が無い").toBe(true);
    expect(
      readFileSync(join(PLACE, "both.html"), "utf8"),
      "standalone の頁が classic script を置かなかった",
    ).toContain('<script src="standalone/dragon.js"></script>');
    expect(
      readFileSync(join(STANDALONE, "dragon.js"), "utf8"),
      "dragon.js に top-level の ES module 構文が在る",
    ).not.toMatch(/^(import|export) /mu);
    expect(FILE_PAGE.get()?.players, "classic script の standalone が図を描かなかった").toBe(2);
  });

  it("standalone-css-loads-bundled-fonts", () => {
    expect(built(), "dist/standalone/dragon.js が無い").toBe(true);
    const seen = CSS_PAGE.get();
    expect(seen?.fontLoaded, "standalone の CSS が Yusei Magic を loaded にしなかった").toBe(true);
    expect(
      seen?.fontFiles.some((url) => /\/yusei-\d+\.woff2$/u.test(url)),
      "standalone/fonts の書体を file: で読まなかった",
    ).toBe(true);
    expect(seen?.outside, "standalone の CSS が外へ通信した").toEqual([]);
  });

  it("standalone-draws-without-css", () => {
    expect(NO_CSS_PAGE.get()).toMatchObject({
      players: 2,
      errors: [],
      outside: [],
      fontLoaded: false,
      fontFiles: [],
    });
  });

  it("standalone-loads-adjacent-css-once", () => {
    expect(built(), "dist/standalone/dragon.js が無い").toBe(true);
    const seen = FILE_PAGE.get();
    expect(seen?.players).toBe(2);
    expect(seen?.fontLoaded).toBe(true);
    expect(seen?.stylesheetLinks).toBe(1);
    expect(CSS_PAGE.get()?.stylesheetLinks).toBe(1);
    expect(seen?.outside).toEqual([]);
  });

  it("standalone-icons-file-draws-named-icons", () => {
    expect(built(), "dist/standalone/dragon.js が無い").toBe(true);
    const glyph = bridgeGlyph();
    expect(glyph, "既定の入口で Tabler の石の橋の path を取れなかった").toBeTruthy();
    expect(
      ICON_PAGE.get()?.iconPaths,
      "dragon-icons.js が tabler:building-bridge-2 を描かなかった",
    ).toContain(glyph);
  });

  it("standalone-script-leaves-icon-table-out", () => {
    expect(built(), "dist/standalone/dragon.js が無い").toBe(true);
    const glyph = bridgeGlyph();
    expect(glyph, "既定の入口で Tabler の石の橋の path を取れなかった").toBeTruthy();
    expect(
      readFileSync(join(STANDALONE, "dragon.js"), "utf8"),
      "dragon.js に Tabler の icon table が入っている",
    ).not.toContain(glyph);
    expect(
      readFileSync(join(STANDALONE, "dragon-icons.js"), "utf8"),
      "dragon-icons.js に Tabler の石の橋の path が無い",
    ).toContain(glyph);
  });

  it("standalone-exports-html-over-http", () => {
    expect(built(), "dist/standalone/dragon.js が無い").toBe(true);
    const result = HTTP_EXPORT.get();
    expect(result?.saved, "HTTP の頁で HTML をエクスポートできなかった").toBeTruthy();
    expect(result?.saved, "書き出した HTML に外の script src が在る").not.toMatch(
      /<script[^>]+\bsrc=/iu,
    );
    expect(
      result?.opened?.players,
      "書き出した HTML を file で開いて図を描かなかった",
    ).toBeGreaterThan(0);
    expect(result?.opened?.outside, "書き出した HTML が file: data: blob: 以外へ通信した").toEqual(
      [],
    );
    expect(result?.requests, "HTTP の書き出し元が localhost 以外へ通信した").toEqual([]);
  });

  it("standalone-html-export-disabled-on-file", () => {
    expect(built(), "dist/standalone/dragon.js が無い").toBe(true);
    const menu = FILE_MENU.get();
    expect(menu?.ja.disabled, "file の日本語頁で HTML のエクスポートを無効にしなかった").toBe(true);
    expect(menu?.ja.reason, "file の日本語頁で HTTP を含む理由を示さなかった").toContain("HTTP");
    expect(menu?.en.disabled, "file の英語頁で HTML のエクスポートを無効にしなかった").toBe(true);
    expect(menu?.en.reason, "file の英語頁で HTTP を含む理由を示さなかった").toContain("HTTP");
    expect(menu?.en.reason, "file の英語頁の理由に日本語が混ざった").not.toMatch(
      /[ぁ-んァ-ヶ一-龯]/u,
    );
    expect(
      [...(menu?.ja.others ?? []), ...(menu?.en.others ?? [])],
      "file の頁で HTML 以外の6形式を無効にした",
    ).not.toContain(true);
  });

  it("standalone-zip-holds-the-folder", () => {
    expect(built(), "dist/standalone/dragon.js が無い").toBe(true);
    const zip = ZIP.get();
    expect(zip.exists, "dragon-standalone-0.0.0-test.zip が無い").toBe(true);
    expect(zip.entries.sort(), "standalone の zip の中身が dist/standalone と一致しない").toEqual(
      filesUnder(STANDALONE)
        .map((file) => join("standalone", file))
        .sort(),
    );
  });

  it("release-steps-attach-standalone-zip", () => {
    const text = readFileSync(join(REPO, "docs", "maintaining.md"), "utf8");
    expect(text, "リリース手順に standalone-zip.mjs を起こす行が無い").toMatch(
      /node scripts\/standalone-zip\.mjs/u,
    );
    expect(text, "gh release create の行に dragon-standalone- の zip を添付していない").toMatch(
      /^.*gh release create.*dragon-standalone-.*\.zip.*$/mu,
    );
  });

  it("standalone-docs-show-placing", () => {
    const placing = '<script src="standalone/dragon.js"></script>';
    expect(
      readFileSync(join(ROOT, "README.md"), "utf8"),
      "英語 README に standalone の置き方が無い",
    ).toContain(placing);
    expect(
      readFileSync(join(ROOT, "README.ja.md"), "utf8"),
      "日本語 README に standalone の置き方が無い",
    ).toContain(placing);
    const content = readFileSync(
      join(REPO, "apps", "playground-spa", "src", "docs", "content.ts"),
      "utf8",
    );
    expect(
      (content.match(/<script src=\\?"standalone\/dragon\.js\\?">/gu) ?? []).length,
      "playground の日英の説明に standalone の置き方が2回無い",
    ).toBeGreaterThanOrEqual(2);
  });
});
