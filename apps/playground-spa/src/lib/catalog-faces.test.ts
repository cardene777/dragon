/**
 * カタログの図の札が絵を枠内に収めること (#4112)。
 *
 * `checkout` の操作パネルを含め、実際に描いた図の大きさと字の折返しは jsdom では測れないため、build した頁を実ブラウザで読む。
 * 頁を開いて待って測る仕事は file を読み込む段で済ませ、件は結果だけを確かめる (#4129)。
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { atLoad } from "../../../../packages/dragon/test/at-load";
import { PAGE_LIMIT_MS, readUntilEqual, within } from "../../../../packages/dragon/test/page-wait";
import { fileChromium } from "../../../../packages/dragon/test/page-needs";
import { BASE, builtDir } from "./playground-support";

/** build した見本帳を置くURL */
const SITE = `http://localhost${BASE}`;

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

type Page = Awaited<ReturnType<Awaited<ReturnType<typeof fileChromium>>["newPage"]>>;

/** build した見本帳の頁を開いて仕事をする */
async function withSite<T>(run: (page: Page) => Promise<T>): Promise<T> {
  const dir = builtDir();
  if (!existsSync(join(dir, "index.html"))) throw new Error("build した見本帳の index.html が無い");
  const context = await (await fileChromium()).newContext({ viewport: { width: 1280, height: 1600 }, locale: "ja-JP" });
  try {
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
    await page.goto(`${SITE}catalog`);
    return await run(page);
  } finally {
    await context.close();
  }
}

const FACES = await atLoad(
  "カタログの図の札を測る頁を開いて、絵と字が枠に収まるか読む",
  () =>
    within(
      withSite(async (page) => {
        const fitted = (): Promise<boolean> =>
          page.evaluate(() => {
            const faces = [...document.querySelectorAll<HTMLElement>('[data-catalog="card-face"]')];
            return (
              faces.length > 0 &&
              faces.every((face) => {
                const stage = face.querySelector<HTMLElement>(".catalog-index-card-stage");
                const figure = face.querySelector<HTMLElement>(".catalog-index-card-figure");
                const drawn = Boolean(figure?.querySelector("svg") || figure?.shadowRoot?.children.length);
                return drawn && Boolean(stage?.style.transform);
              })
            );
          });
        await readUntilEqual(fitted, true, 7000);

        const failures = await page.evaluate(() => {
          const textsIn = (root: ParentNode): HTMLElement[] => {
            const found: HTMLElement[] = [];
            for (const element of root.querySelectorAll<HTMLElement>("*")) {
              found.push(element);
              if (element.shadowRoot) found.push(...textsIn(element.shadowRoot));
            }
            return found;
          };
          const ownText = (element: HTMLElement): string =>
            [...element.childNodes]
              .filter((node) => node.nodeType === Node.TEXT_NODE)
              .map((node) => node.textContent ?? "")
              .join("")
              .trim();
          const scaleOf = (stage: HTMLElement): number => {
            const match = stage.style.transform.match(/scale\(([^)]+)\)/u);
            const scale = Number(match?.[1]);
            return Number.isFinite(scale) && scale > 0 ? scale : 1;
          };
          const failures: string[] = [];

          for (const face of document.querySelectorAll<HTMLElement>('[data-catalog="card-face"]')) {
            const card = face.closest<HTMLAnchorElement>("a[href]");
            const href = card?.getAttribute("href") ?? "札の行き先なし";
            const figure = face.querySelector<HTMLElement>(".catalog-index-card-figure");
            const stage = face.querySelector<HTMLElement>(".catalog-index-card-stage");
            if (!figure || !stage) {
              failures.push(`${href}: 絵を測る要素が無い`);
              continue;
            }

            const faceRect = face.getBoundingClientRect();
            const figureRect = figure.getBoundingClientRect();
            // 縦に長い図は上から見せ、下端だけ札の枠で切る
            if (
              figureRect.left < faceRect.left - 2 ||
              figureRect.top < faceRect.top - 2 ||
              figureRect.right > faceRect.right + 2
            ) {
              failures.push(`${href}: 絵が札の枠から出る`);
            }
            if (figureRect.width < faceRect.width * 0.4) failures.push(`${href}: 絵が札の幅を使わない`);

            const scale = scaleOf(stage);
            for (const element of textsIn(face)) {
              const text = ownText(element);
              if ([...text].length < 3) continue;
              const style = getComputedStyle(element);
              const fontSize = Number.parseFloat(style.fontSize);
              const lineHeight = Number.parseFloat(style.lineHeight) || fontSize * 1.2;
              const rect = element.getBoundingClientRect();
              if (rect.height > lineHeight * scale * 3 && rect.width < fontSize * scale * 2) {
                failures.push(`${href}: 「${text}」が1字ずつ縦に並ぶ`);
              }
            }
          }
          return failures;
        });
        return failures;
      }),
      PAGE_LIMIT_MS,
      "カタログの図の札を測る頁の仕事",
    ),
);

describe("カタログの図の札 (#4112)", () => {
  it("catalog-kind-card-faces-fit", () => {
    expect(FACES.get(), "札の絵が枠に収まらないか、字が1字ずつ縦に並ぶ").toEqual([]);
  });
});
