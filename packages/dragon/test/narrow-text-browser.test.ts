/**
 * 幅390pxと320pxの頁で全見本を描き、図の中の字が10.5pxより小さくならないことをChromiumで確かめる (#4141)。
 * 購入の図はShadow DOMの中へ描くため、ここで測る通常の図の字を持たないので外す。
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { atLoad } from "./at-load";
import { fileChromium } from "./page-needs";

// package の根を字で書いて dir を歩くと、関係する検査を選ぶ命令がどの変更でもこの検査を選ぶ (#3763)。歩く dir と読む dir だけを書く
const CDN = fileURLToPath(new URL("../dist/cdn", import.meta.url));
const ENTRY = "dragon.js";
const PAGE = "http://localhost/";
const LOCAL_ROOT = `${PAGE}cdn/`;
const SETTLE = 15_000;
const PAGES_AT_ONCE = 6;
const EXAMPLES = fileURLToPath(new URL("../examples", import.meta.url));
const FONT_CSS =
  /^https:\/\/cdn\.jsdelivr\.net\/npm\/@fontsource-variable\/(noto-sans-jp|jetbrains-mono)@[^/]+\/index\.css$/u;

interface Measurement {
  width: number;
  file: string;
  min: number;
  text: string;
  mode: string;
}

const escape = (text: string): string => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/** `examples`の配下にある日本語と英語の全ての見本 */
function exampleFiles(dir = EXAMPLES): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? exampleFiles(path) : entry.name.endsWith(".dragon") ? [relative(EXAMPLES, path)] : [];
  });
}

function isPurchaseDiagram(source: string): boolean {
  return (
    source
      .split("\n")
      .map((line) => line.trim())
      .find((line) => line && !line.startsWith("//"))
      ?.startsWith("checkout") ?? false
  );
}

const MEASURED = await atLoad("幅390pxと320pxで全見本の字を測る", async () => {
  const browser = await fileChromium();
  const rows: Measurement[] = [];
  const excluded: string[] = [];
  const files = exampleFiles().sort();
  for (const width of [390, 320]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, reducedMotion: "reduce" });
    context.setDefaultTimeout(SETTLE);
    try {
      const measured = await Promise.all(
        Array.from({ length: PAGES_AT_ONCE }, async (_, column) => {
          const columnRows: Array<{ index: number; row: Measurement }> = [];
          for (let index = column; index < files.length; index += PAGES_AT_ONCE) {
            const file = files[index];
            if (file === undefined) continue;
            const source = readFileSync(join(EXAMPLES, file), "utf8");
            if (isPurchaseDiagram(source)) {
              if (width === 390) excluded.push(source);
              continue;
            }
            const lang = file.endsWith(".en.dragon") ? "en" : "ja";
            const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>body{margin:0;padding:0 16px}</style><script type="module" src="${LOCAL_ROOT}${ENTRY}"></script></head><body><pre class="dragon">${escape(source)}</pre></body></html>`;
            const page = await context.newPage();
            await page.route("**/*", async (route) => {
              const url = route.request().url();
              if (url === PAGE) return route.fulfill({ contentType: "text/html; charset=utf-8", body: html });
              if (url.startsWith(LOCAL_ROOT)) {
                const path = join(CDN, url.slice(LOCAL_ROOT.length));
                return route.fulfill({
                  contentType: path.endsWith(".js") ? "text/javascript" : "application/json",
                  body: readFileSync(path),
                });
              }
              if (/^http:\/\/localhost\/logos\/\d{2,3}\.js$/u.test(url)) {
                const name = new URL(url).pathname.split("/").at(-1)!;
                return route.fulfill({
                  contentType: "text/javascript",
                  body: readFileSync(join(CDN, "../logos", name)),
                });
              }
              if (FONT_CSS.test(url)) return route.fulfill({ contentType: "text/css", body: "" });
              return route.abort();
            });
            try {
              await page.goto(PAGE);
              await page.waitForFunction(
                () =>
                  !document.querySelector("[data-detail-pending]") &&
                  (document.querySelector('svg[data-dragon="figure"], [data-dragon="judge"]') !==
                    null ||
                    document.querySelector(".dg-detail-view")?.shadowRoot?.querySelector("svg") !=
                      null),
                undefined,
                { timeout: SETTLE },
              );
              await page.evaluate(async () => {
                await document.fonts.ready;
                await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
              });
              const found = await page.evaluate((frameWidth) => {
                const sheet = document.querySelector(".dg-detail-view")?.shadowRoot;
                const scope = sheet ?? document;
                const items = [
                  ...scope.querySelectorAll<SVGTextElement | SVGTSpanElement | HTMLElement>(
                    "svg text, svg tspan, [data-dragon='judge'] span, [data-dragon='judge'] th, [data-dragon='judge'] td",
                  ),
                ]
                  .filter(
                    (element) =>
                      element.textContent?.trim() &&
                      !element.querySelector("tspan") &&
                      !element.closest('[data-dragon="overview"]'),
                  )
                  .map((element) => {
                    const style = getComputedStyle(element);
                    const rect = element.getBoundingClientRect();
                    const ctm =
                      element instanceof SVGGraphicsElement ? element.getScreenCTM() : null;
                    return {
                      element,
                      style,
                      rect,
                      size: Number.parseFloat(style.fontSize),
                      scale: ctm ? Math.hypot(ctm.a, ctm.b) : 1,
                    };
                  })
                  .filter(
                    ({ style, rect }) =>
                      style.visibility !== "hidden" &&
                      style.display !== "none" &&
                      Number(style.opacity) !== 0 &&
                      rect.width > 0 &&
                      rect.right >= 0 &&
                      rect.left <= frameWidth,
                  );
                const least = items.sort((a, b) => a.size * a.scale - b.size * b.scale)[0];
                return {
                  min: least ? least.size * least.scale : Number.NaN,
                  text: least?.element.textContent?.trim().slice(0, 16) ?? "",
                  mode: document.querySelector("[data-view]")?.getAttribute("data-view") ?? "",
                };
              }, width);
              columnRows.push({ index, row: { width, file, ...found } });
            } catch (error) {
              const detail = await page.locator(".dragon-error").allTextContents();
              throw new Error(`${file} / ${width}px: ${detail.join(" / ") || String(error)}`, {
                cause: error,
              });
            } finally {
              await page.close();
            }
          }
          return columnRows;
        }),
      );
      rows.push(...measured.flat().sort((a, b) => a.index - b.index).map(({ row }) => row));
    } finally {
      await context.close();
    }
  }
  return { excluded, rows };
});

describe("狭い頁の全見本の文字サイズ (#4141)", () => {
  it("narrow-figures-keep-text-at-least-10-5px", () => {
    const { excluded, rows } = MEASURED.get();
    expect(excluded).not.toHaveLength(0);
    expect(excluded.every(isPurchaseDiagram)).toBe(true);
    const failures = rows
      .filter((row) => !Number.isFinite(row.min) || row.min < 10.5)
      .map(
        (row) =>
          `幅${row.width}px、見本${row.file}、一番小さい文字${row.min}px、「${row.text}」、見せ方${row.mode}`,
      );
    expect(failures, failures.join("\n")).toEqual([]);
  });
});
