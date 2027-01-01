/**
 * 見本帳の組み込みの説明 (#3701)。
 *
 * 使い方の頁の組み込みの節は、scriptの1行、npmの関数、Web Component、iframe の4つの置き方ごとに、
 * package の README の組み込みの節と同じコードを囲みで出し、囲みのコピーのボタンでコードを写せる。出口は見本の頁を指す。
 * 見本の頁 (`/embedding`) は、4つの置き方で同じ記法 (`src/embed/sample.dragon`) の図を帯つきで置く。
 * scriptの1行は見本帳に写した本物の入口 (`script/cdn/dragon.js`) を読む頁をiframeで開き、npmの関数は`mountDragon`で、
 * Web Componentは`<dragon-diagram>`で、iframeは埋め込みの頁で置く。
 *
 * build した見本帳を`http://localhost/dragon/`に置き、GitHub Pagesと同じく拡張子の無い経路に同じ名前の`.html`を返す。
 * 入口が読む字の CSS は jsDelivr へ取りに行かず、空の CSS を返す。
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { atLoad } from "../../../../packages/dragon/test/at-load";
import { PAGE_LIMIT_MS, inOrder, readUntilEqual, within } from "../../../../packages/dragon/test/page-wait";
import { fileChromium } from "../../../../packages/dragon/test/page-needs";
import { codeBlocks, sectionOf } from "../../../../packages/dragon/test/markdown-sections";
import { app, BASE, builtDir, root } from "./playground-support";
import { DOCS } from "../docs/content";
import { TOOL_SECTIONS } from "../docs/guide";
import { htmlToDiagram } from "../../../../packages/dragon/src/html-form/convert";
import "../../../../packages/dragon/src/kind-use/sequence";

/** 頁と、iframeの中の頁。見本帳は Playwright を依存に持たないので、型は Chromium を起こす関数から引く */
type Page = Awaited<ReturnType<Awaited<ReturnType<typeof fileChromium>>["newPage"]>>;
type Frame = ReturnType<Page["mainFrame"]>;

/** 見本帳の置き場 */
const SITE = `http://localhost${BASE}`;
/** エディタとdragonの印が開く公開した見本帳 */
const GALLERY = "https://cardene777.github.io/dragon/";
/** 5つの置き方。見本の頁の札の`data-embed-way`と同じ並び */
const WAYS = ["script", "npm", "element", "iframe", "standalone"] as const;
/** 帯のボタンの並び */
const BUTTONS = ["code", "editor", "copy", "export", "expand"];

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

/** README の組み込みの節のコード */
const readmeCode = (): string[] => codeBlocks(sectionOf(readFileSync(join(root, "packages/dragon/README.ja.md"), "utf8"), "## 他のツールに組み込む"));

/** 見本の頁の記法の file */
const SAMPLE = join(app, "src/embed/sample.dragon");
/** HTMLの形の使い方の節の例 */
const HTML_EXAMPLE = join(app, "src/docs/examples/html.html");
/** JSONの使い方の節の例。原本の検査を読んでから同じ入口で読む */
const DOCS_JSON = await atLoad("使い方のJSONの節の例を読む", async () => {
  const input = JSON.parse(readFileSync(join(app, "src/docs/examples/json.json"), "utf8")) as object;
  const light = await import("@cardenelabs/dragon/light");
  await light.loadFor(input);
  return light.readDiagram(input);
});
/** 配る前の standalone の置き場 */
const STANDALONE = join(root, "packages/dragon/dist/standalone");

/** 見本の記法の題。1 行目の図の種類の後ろの字。記法の file が無い時は空の字 */
const sampleTitleText = (): string =>
  existsSync(SAMPLE) ? (readFileSync(SAMPLE, "utf8").split("\n")[0] ?? "").replace(/^\S+\s+/u, "").trim() : "";

/** 見本の記法の題。記法の file が無い時は判定で落とす */
function sampleTitle(): string {
  expect(existsSync(SAMPLE), "見本の頁の記法 (src/embed/sample.dragon) が無い").toBe(true);
  return sampleTitleText();
}

/** build した見本帳の`path`を日本語の端末で開いて`run`を回す。頁は file で 1 つの Chromium の文脈ごとに開いて閉じる */
async function withSite<T>(path: string, run: (page: Page) => Promise<T>): Promise<T> {
  const dir = builtDir();
  expect(existsSync(join(dir, "index.html")), "build した見本帳の index.html が無い").toBe(true);
  const context = await (
    await fileChromium()
  ).newContext({ viewport: { width: 1280, height: 1600 }, locale: "ja-JP" });
  try {
    await context.grantPermissions(["clipboard-read", "clipboard-write"], {
      origin: "http://localhost",
    });
    await context.route(`${GALLERY}**`, (route) =>
      route.fulfill({
        contentType: "text/html; charset=utf-8",
        body: "<!doctype html><title>gallery</title>",
      }),
    );
    await context.route("https://cdn.jsdelivr.net/**", (route) =>
      route.fulfill({ contentType: "text/css", body: "" }),
    );
    await context.route("http://localhost/**", (route) => {
      const url = decodeURIComponent(new URL(route.request().url()).pathname);
      if (!url.startsWith(BASE)) return route.fulfill({ status: 404 });
      const rel = url.slice(BASE.length);
      const file = resolve(dir, rel === "" ? "index.html" : rel);
      if (!file.startsWith(`${dir}/`)) return route.fulfill({ status: 404 });
      const found = existsSync(file) && statSync(file).isFile() ? file : existsSync(`${file}.html`) ? `${file}.html` : undefined;
      if (found) return route.fulfill({ contentType: TYPES[extname(found)] ?? "application/octet-stream", body: readFileSync(found) });
      return route.fulfill({ status: 404, contentType: TYPES[".html"], body: readFileSync(join(dir, "404.html")) });
    });
    const page = await context.newPage();
    await page.goto(`${SITE}${path}`);
    return await run(page);
  } finally {
    await context.close();
  }
}

/** 帯つきの図の帯のボタンと題と、図を描いたか。`host`の下で最初の帯つきの図を見る */
interface Framed {
  buttons: (string | undefined)[];
  title: string;
  drawn: boolean;
}
const framedIn = (frame: Frame | Page, selector: string): Promise<Framed> =>
  frame.evaluate((query) => {
    const host = document.querySelector(query);
    const place = host?.shadowRoot ?? host;
    const root = (place?.querySelector(".dragon-frame") ?? null)?.shadowRoot ?? null;
    return {
      buttons: root ? [...root.querySelectorAll<HTMLElement>(".dg-header-actions > [data-action]")].map((el) => el.dataset.action) : [],
      title: root?.querySelector(".dg-header-title")?.textContent?.trim() ?? "",
      drawn: root?.querySelector('[data-dragon="player"] svg') != null,
    };
  }, selector);

/** 札`way`の中のiframeの中の頁 */
async function cardFrame(page: Page, way: string): Promise<Frame | undefined> {
  const handle = await page.locator(`[data-embed-way="${way}"] iframe`).first().elementHandle({ timeout: 1000 }).catch(() => null);
  return (await handle?.contentFrame()) ?? undefined;
}

/** `dir` の下の file。配った standalone と元の byte を比べる */
function filesUnder(dir: string, base = dir): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path, base) : [path.slice(base.length + 1)];
  });
}

// standalone の file は build の後に読む。無い時も空の結果を返して件で不足を知らせる
const STANDALONE_FOLDER = await atLoad("build した見本帳にstandaloneのfileを写したか読む", () => {
  const target = join(builtDir(), "standalone");
  const sourceFiles = filesUnder(STANDALONE);
  return {
    sourceFiles,
    targetFiles: filesUnder(target),
    changed: sourceFiles.filter(
      (file) =>
        !existsSync(join(target, file)) ||
        !readFileSync(join(target, file)).equals(readFileSync(join(STANDALONE, file))),
  ),
  };
});

// 頁を開いて組み込みの節を触ると、混んだ機械で 1 件の上限 (10 秒) を超えた (#3738)。
// file を読み込む段で頁を開いて節のコードと写した字と出口を読み、件はその中身を確かめる
const EMBED_SECTION = await atLoad("使い方の頁を開き、組み込みの節を読む", () =>
  withSite("docs#embed", async (page) => {
    const section = page.locator('[data-section="embed"]');
    await section.waitFor({ timeout: 6000 }).catch(() => undefined);
    const shown = await section.locator('pre[data-docs="command"] code').allTextContents();
    // 囲みのコピーのボタンを押し、写した字が届くまで待つ
    await section.locator('[data-docs="copy"]').first().click({ timeout: 2000 });
    await page.waitForFunction(async () => (await navigator.clipboard.readText()) !== "", undefined, { timeout: 2000 }).catch(() => undefined);
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    return {
      shown,
      copied,
      exit: await section.locator('[data-docs="embedding-link"]').getAttribute("href"),
    };
  }),
);

// 見本の頁を開いて 5 つの置き方の図を待つと、混んだ機械で 1 件の上限 (10 秒) を超えた (#3816)。
// file を読み込む段で頁を開いて札と図を待ち、件は元の件と同じ順に確かめる。待つ途中で落ちても、件は落ちる前に読んだ値を先に確かめる
const FIVE_WAYS = await atLoad("見本の頁を開き、5つの置き方の札と図を読む", () =>
  within(
    withSite("embedding", async (page) => {
      const ways = (): Promise<(string | undefined)[]> =>
        page.evaluate(() => [...document.querySelectorAll<HTMLElement>("[data-embed-way]")].map((card) => card.dataset.embedWay));
      const step = inOrder();
      const cards = await step("5つの置き方の札を待つ", () => readUntilEqual(ways, [...WAYS], 6000));
      // 札ごとにコードを持つ
      const codes = await step("札ごとのコードを読む", () =>
        page.evaluate(() => [...document.querySelectorAll("[data-embed-way]")].map((card) => card.querySelector("pre code")?.textContent?.trim() ?? "")),
      );
      // 5つの置き方で同じ記法の図を帯つきで置く
      const want: Framed = { buttons: BUTTONS, title: sampleTitleText(), drawn: true };
      const figures = async (): Promise<Record<string, Framed | undefined>> => {
        const script = await cardFrame(page, "script");
        const iframe = await cardFrame(page, "iframe");
        const standalone = await cardFrame(page, "standalone");
        return {
          script: script ? await framedIn(script, ".dragon-figure") : undefined,
          npm: await framedIn(page, '[data-embed-way="npm"] [data-embed="figure"]'),
          element: await framedIn(page, '[data-embed-way="element"] dragon-diagram'),
          iframe: iframe ? await framedIn(iframe, "#root") : undefined,
          standalone: standalone ? await framedIn(standalone, "#root") : undefined,
        };
      };
      const drawn = await step("5つの置き方で置いた図を待つ", () => readUntilEqual(figures, { script: want, npm: want, element: want, iframe: want, standalone: want }, 7000));
      return { cards, codes, figures: drawn };
    }),
    PAGE_LIMIT_MS,
    "見本の頁の仕事",
  ),
);

// カタログのHTMLの頁は、入口が無い時も空の結果を返して件で不足を知らせる
const CATALOG_HTML_PAGE = await atLoad("カタログからHTMLの頁を開き、standaloneで描く所を読む", () =>
  within(
    withSite("catalog/sequence", async (page) => {
      const open = page.locator('[data-catalog="open-html"]').first();
      await open.first().waitFor({ timeout: 6000 }).catch(() => undefined);
      if ((await open.count()) === 0)
        return {
          opened: false,
          pre: false,
          form: false,
          script: "",
          drawn: false,
          requests: [] as string[],
        };
      const requests: string[] = [];
      const popup = page.waitForEvent("popup").catch(() => undefined);
      page.context().on("request", (request) => requests.push(request.url()));
      await page.evaluate(() => {
        const make = URL.createObjectURL.bind(URL);
        const kept: Blob[] = [];
        Object.assign(window, { keptBlobs: kept });
        URL.createObjectURL = (object: Blob | MediaSource) => {
          if (object instanceof Blob) kept.push(object);
          return make(object);
        };
      });
      await open.click({ timeout: 2000 }).catch(() => undefined);
      const shown = await popup;
      if (!shown)
        return { opened: false, pre: false, form: false, script: "", drawn: false, requests };
      await shown.waitForLoadState("load", { timeout: 6000 }).catch(() => undefined);
      await shown
        .waitForFunction(
          () => {
            const has = (root: Document | ShadowRoot | Element): boolean =>
              root.querySelector('[data-dragon="player"] svg') !== null ||
              [...root.querySelectorAll<HTMLElement>("*")].some(
                (element) => element.shadowRoot !== null && has(element.shadowRoot),
              );
            return has(document);
          },
          undefined,
          { timeout: 6000 },
        )
        .catch(() => undefined);
      const source = await page.evaluate(async () => {
        const kept = (window as unknown as { keptBlobs?: Blob[] }).keptBlobs ?? [];
        return (await kept[kept.length - 1]?.text()) ?? "";
      });
      return {
        opened: true,
        pre: /<pre\b[^>]*class="[^"]*\bdragon\b/u.test(source),
        form: /<dg-[a-z]/u.test(source),
        script: await shown
          .locator("script")
          .evaluateAll(
            (scripts) =>
              scripts
                .map((script) => script.getAttribute("src") ?? "")
                .find((src) => src.endsWith("standalone/dragon.js")) ?? "",
  ),
        drawn: await shown.evaluate(() => {
          const has = (root: Document | ShadowRoot | Element): boolean =>
            root.querySelector('[data-dragon="player"] svg') !== null ||
            [...root.querySelectorAll<HTMLElement>("*")].some(
              (element) => element.shadowRoot !== null && has(element.shadowRoot),
            );
          return has(document);
        }),
        requests,
      };
    }),
    PAGE_LIMIT_MS,
    "カタログのHTMLの頁の仕事",
  ),
);

// 使い方のHTMLの節と例は、節やfileが無い時も空の結果を返して件で不足を知らせる
const DOCS_HTML = await atLoad("使い方のHTMLの節と例を読む", () =>
  within(
    withSite("docs#html", async (page) => {
      const section = page.locator('[data-section="html"]');
      await section
        .first()
        .waitFor({ timeout: 6000 })
        .catch(() => undefined);
      if ((await section.count()) === 0) return { drawn: false, exit: null };
      await page
        .waitForFunction(
          () => {
            const has = (root: Document | ShadowRoot | Element): boolean =>
              root.querySelector('[data-dragon="player"] svg') !== null ||
              [...root.querySelectorAll<HTMLElement>("*")].some(
                (element) => element.shadowRoot !== null && has(element.shadowRoot),
              );
            return has(document.querySelector('[data-section="html"]') ?? document);
          },
          undefined,
          { timeout: 6000 },
        )
        .catch(() => undefined);
      return {
        exit: await section.locator('[data-docs="embedding-link"]').getAttribute("href"),
        drawn: await page.evaluate(() => {
          const has = (root: Document | ShadowRoot | Element): boolean =>
            root.querySelector('[data-dragon="player"] svg') !== null ||
            [...root.querySelectorAll<HTMLElement>("*")].some(
              (element) => element.shadowRoot !== null && has(element.shadowRoot),
            );
          return has(document.querySelector('[data-section="html"]') ?? document);
        }),
      };
    }),
    PAGE_LIMIT_MS,
    "使い方のHTMLの節の仕事",
  ),
);

// standalone の札のiframeは、札が無い時も空の結果を返して件で不足を知らせる
const STANDALONE_CARD = await atLoad("standaloneの札のHTMLの頁を読む", () =>
  within(
    withSite("embedding", async (page) => {
      const card = page.locator('[data-embed-way="standalone"]');
      await card.first().waitFor({ timeout: 6000 }).catch(() => undefined);
      if ((await card.count()) === 0)
        return { code: "", script: "", pre: false, form: false, drawn: false };
      await card.locator("iframe").first().waitFor({ timeout: 6000 }).catch(() => undefined);
      const frame = await cardFrame(page, "standalone");
      if (!frame)
        return {
          code: (await card.locator("pre code").textContent()) ?? "",
          script: "",
          pre: false,
          form: false,
          drawn: false,
        };
      await frame
        .waitForFunction(
          () => {
            const has = (root: Document | ShadowRoot | Element): boolean =>
              root.querySelector('[data-dragon="player"] svg') !== null ||
              [...root.querySelectorAll<HTMLElement>("*")].some(
                (element) => element.shadowRoot !== null && has(element.shadowRoot),
              );
            return has(document);
          },
          undefined,
          { timeout: 6000 },
        )
        .catch(() => undefined);
      const source = await frame.evaluate(async () => (await fetch(location.href)).text());
      return {
        code: (await card.locator("pre code").textContent()) ?? "",
        script: await frame
          .locator("script")
          .evaluateAll(
            (scripts) =>
              scripts
                .map((script) => script.getAttribute("src") ?? "")
                .find((src) => src.endsWith("standalone/dragon.js")) ?? "",
  ),
        pre: /<pre\b[^>]*class="[^"]*\bdragon\b/u.test(source),
        form: /<dg-[a-z]/u.test(source),
        drawn: await frame.evaluate(() => {
          const has = (root: Document | ShadowRoot | Element): boolean =>
            root.querySelector('[data-dragon="player"] svg') !== null ||
            [...root.querySelectorAll<HTMLElement>("*")].some(
              (element) => element.shadowRoot !== null && has(element.shadowRoot),
            );
          return has(document);
        }),
      };
    }),
    PAGE_LIMIT_MS,
    "standaloneの札のHTMLの頁の仕事",
  ),
);

describe("見本帳の組み込みの説明 (#3701)", () => {
  it("site-copies-standalone-folder", () => {
    const seen = STANDALONE_FOLDER.get();
    expect(seen.sourceFiles, "packages/dragon/dist/standalone/ に配るfileが無い").toEqual(
      expect.arrayContaining(["dragon.js", "dragon.css", "dragon-icons.js"]),
    );
    expect(seen.targetFiles, "buildした見本帳にstandalone/が無い").toEqual(
      expect.arrayContaining(["dragon.js", "dragon.css", "dragon-icons.js"]),
    );
    expect(
      seen.targetFiles.some((file) => file.startsWith("fonts/")),
      "buildした見本帳にstandalone/fonts/が無い",
    ).toBe(true);
    expect(seen.changed, "standalone/のfileが元のstandaloneと同じbyteで写っていない").toEqual([]);
  });

  it("catalog-opens-html-page-with-standalone", () => {
    const seen = CATALOG_HTML_PAGE.get();
    expect(seen.opened, "カタログの見本にHTMLの頁を開く操作が無い").toBe(true);
    expect(seen.pre, "開いたHTMLの頁にpre.dragonが残る").toBe(false);
    expect(seen.form, "開いたHTMLの頁に<dg-の図が無い").toBe(true);
    expect(seen.script, "開いたHTMLの頁がstandalone/dragon.jsを読まない").toMatch(
      /standalone\/dragon\.js$/u,
    );
    expect(seen.drawn, "開いたHTMLの頁がstandaloneで図を描かない").toBe(true);
    expect(
      seen.requests.every(
        (url) => url.startsWith(SITE) || url.startsWith("data:") || url.startsWith("blob:"),
  ),
      "開いたHTMLの頁が見本帳の外へ通信する",
    ).toBe(true);
  });
  it("docs-page-has-embed-section", () => {
    const code = readmeCode();
    expect(code.length, "README の組み込みの節のコードの数").toBeGreaterThanOrEqual(4);
    const { shown, copied, exit } = EMBED_SECTION.get();
    // 4つの置き方のコードは README の組み込みの節と同じ物
    expect(shown, "使い方の頁の組み込みの節のコード").toEqual(code);
    // 囲みのコピーのボタンでコードを写せる
    expect(copied, "コピーのボタンで写した字").toBe(code[0]);
    // 出口は見本の頁を指す
    expect(exit, "組み込みの節の出口").toBe(`${BASE}embedding`);
  });

  it("embed-sample-page-shows-five-ways", () => {
    const title = sampleTitle();
    const seen = FIVE_WAYS.get();
    expect(
      seen.cards.get(),
      "見本の頁の札がscript、npm、element、iframe、standaloneの順で無い",
    ).toEqual([...WAYS]);
    // 札ごとにコードを持つ
    const codes = seen.codes.get();
    expect(codes.filter((text) => text === ""), "コードの無い札").toEqual([]);
    // 5つの置き方で同じ記法の図を帯つきで置く
    const want: Framed = { buttons: BUTTONS, title, drawn: true };
    expect(seen.figures.get(), "5つの置き方で同じ図を帯つきで描かない").toEqual({
      script: want,
      npm: want,
      element: want,
      iframe: want,
      standalone: want,
    });
  });

  it("embed-sample-standalone-card-shows-page", () => {
    const seen = STANDALONE_CARD.get();
    expect(seen.script, "standaloneの札の頁がstandalone/dragon.jsを読まない").toMatch(
      /standalone\/dragon\.js$/u,
    );
    expect(seen.pre, "standaloneの札の頁にpre.dragonが残る").toBe(false);
    expect(seen.form, "standaloneの札の頁に<dg-の図が無い").toBe(true);
    expect(seen.drawn, "standaloneの札の頁が図を描かない").toBe(true);
    expect(seen.code, "standaloneの札のコードがstandalone/dragon.jsを読まない").toContain(
      '<script src="standalone/dragon.js"></script>',
    );
    expect(seen.code, "standaloneの札のコードに<dg-の図が無い").toContain("<dg-");
  });

  it("docs-html-section-follows-json", () => {
    const ids = TOOL_SECTIONS as readonly string[];
    expect(ids[ids.indexOf("json") + 1], "使い方のhtmlの節がjsonの直後に無い").toBe("html");
    for (const lang of ["ja", "en"] as const) {
      const paragraphs = DOCS[lang].text.html;
      expect(paragraphs.join("\n"), `${lang}のHTMLの節が<dg-のHTMLの形を説明しない`).toContain(
        "<dg-",
      );
      expect(
        paragraphs.join("\n"),
        `${lang}のHTMLの節がstandalone/dragon.jsを説明しない`,
      ).toContain("standalone/dragon.js");
      if (lang === "en")
        expect(paragraphs.join("\n"), "英語のHTMLの節にかなまたは漢字がある").not.toMatch(
          /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u,
        );
    }
    expect(DOCS_HTML.get().exit, "HTMLの節の出口がembeddingでない").toBe(`${BASE}embedding`);
  });

  it("docs-html-example-draws", () => {
    const html = existsSync(HTML_EXAMPLE) ? readFileSync(HTML_EXAMPLE, "utf8") : "";
    const json = DOCS_JSON.get();
    const read = htmlToDiagram(html);
    expect(html, "使い方のhtmlの節の例fileが無い").not.toBe("");
    expect(html, "使い方のhtmlの節の例がHTMLの形でない").toContain("<dg-");
    expect(read.ok, "使い方のhtmlの節の例をhtmlToDiagramで読めない").toBe(true);
    expect(json.ok, "使い方のjsonの節の例をreadDiagramで読めない").toBe(true);
    if (!read.ok || !json.ok) return;
    expect(json.diagram.kind).toBe("architecture");
    expect(read.diagram.kind).toBe("sequence");
    expect(read.diagram.steps.flatMap(({ events }) => events)).toEqual([
      expect.objectContaining({
        type: "edge",
        from: "ブラウザ",
        to: "アプリ",
        label: "GET /login",
      }),
    ]);
    expect(DOCS_HTML.get().drawn, "使い方のhtmlの節が図を描かない").toBe(true);
  });
});
