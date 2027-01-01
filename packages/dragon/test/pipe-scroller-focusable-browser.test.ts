/**
 * お金の流れ図を送る枠を実際の Chromium で開き、axe-core の送れる領域の規則を通す (#4142)。
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { atLoad } from "./at-load";
import { fileChromium } from "./page-needs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CDN = join(ROOT, "dist/cdn");
const ENTRY = "dragon.js";
const PAGE = "http://localhost/";
const LOCAL_ROOT = `${PAGE}cdn/`;
const SETTLE = 15_000;
const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const FONT_CSS =
  /^https:\/\/cdn\.jsdelivr\.net\/npm\/@fontsource-variable\/(noto-sans-jp|jetbrains-mono)@[^/]+\/index\.css$/u;

const escape = (text: string): string => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

interface Violation {
  id: string;
  targets: string[][];
}

const CHECKED = await atLoad("日本語と英語の配管の図を axe-core で確かめる", async () => {
  const context = await (
    await fileChromium()
  ).newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  context.setDefaultTimeout(SETTLE);
  try {
    const results: Record<string, Violation[]> = {};
    for (const [file, lang] of [
      ["swap.dragon", "ja"],
      ["swap.en.dragon", "en"],
    ] as const) {
      const source = readFileSync(join(ROOT, "examples", file), "utf8");
      const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><script type="module" src="${LOCAL_ROOT}${ENTRY}"></script></head><body><pre class="dragon">${escape(source)}</pre></body></html>`;
      const page = await context.newPage();
      await page.route("**/*", async (route) => {
        const url = route.request().url();
        if (url === PAGE)
          return route.fulfill({ contentType: "text/html; charset=utf-8", body: html });
        if (url.startsWith(LOCAL_ROOT)) {
          const path = join(CDN, url.slice(LOCAL_ROOT.length));
          return route.fulfill({
            contentType: path.endsWith(".js") ? "text/javascript" : "application/json",
            body: readFileSync(path),
          });
        }
        if (FONT_CSS.test(url)) return route.fulfill({ contentType: "text/css", body: "" });
        return route.abort();
      });
      try {
        await page.goto(PAGE);
        await page.waitForFunction(
          () => document.querySelector('[data-detail-scroll], [data-dragon="pan"]') !== null,
          undefined,
          { timeout: SETTLE },
        );
        await page.addScriptTag({ content: AXE });
        results[lang] = await page.evaluate(async () => {
          const axe = (
            window as unknown as {
              axe: {
                run: (
                  root: Document,
                  options: { runOnly: { type: "rule"; values: string[] } },
                ) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }>;
              };
            }
          ).axe;
          const report = await axe.run(document, {
            runOnly: { type: "rule", values: ["scrollable-region-focusable"] },
          });
          return report.violations.map((violation) => ({
            id: violation.id,
            targets: violation.nodes.map((node) => node.target),
          }));
        });
      } finally {
        await page.close();
      }
    }
    return results;
  } finally {
    await context.close();
  }
});

describe("配管の図を送る枠の axe-core 検査 (#4142)", () => {
  it("pipe-scroller-passes-axe-scrollable-region", () => {
    expect(CHECKED.get(), "scrollable-region-focusable の違反").toEqual({ ja: [], en: [] });
  });
});
