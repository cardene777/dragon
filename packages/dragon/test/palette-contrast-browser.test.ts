/**
 * 色味ごとの止め絵を実際の Chromium で開き、axe-core の字と地のコントラストを通す (#4140)。
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { atLoad } from "./at-load";
import { draw } from "./render-support";
import { fileChromium } from "./page-needs";
import { designOf } from "../src/look/design";
import { paletteFor } from "../src/look/hand-palette";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CDN = join(ROOT, "dist/cdn");
const ENTRY = "dragon.js";
const PAGE = "http://localhost/";
const LOCAL_ROOT = `${PAGE}cdn/`;
const SETTLE = 15_000;
const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const FONT_CSS =
  /^https:\/\/cdn\.jsdelivr\.net\/npm\/@fontsource-variable\/(noto-sans-jp|jetbrains-mono)@[^/]+\/index\.css$/u;
const PALETTES = Object.keys(draw("PALETTES"));
const EXAMPLES = ["multisig.dragon", "transfer-check.en.dragon"] as const;

const escape = (text: string): string => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

interface Result {
  palette: string;
  theme: "light" | "dark";
  example: string;
  figureGround: string | null;
  judgeGround: string | null;
  expectedGround: string;
  violations: { target: string[]; foreground: string; background: string; contrast: string }[];
}

const CHECKED = await atLoad("全色味の止め絵を axe-core で確かめる", async () => {
  const browser = await fileChromium();
  try {
    const results: Result[] = [];
    for (const theme of ["light", "dark"] as const) {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 900 },
        colorScheme: theme,
        reducedMotion: "reduce",
      });
      context.setDefaultTimeout(SETTLE);
      try {
        for (const palette of PALETTES) {
          for (const example of EXAMPLES) {
            const source = readFileSync(join(ROOT, "examples", example), "utf8");
            const html = `<!doctype html><html lang="en" data-theme="${theme}"><head><meta charset="utf-8"><script type="module" src="${LOCAL_ROOT}${ENTRY}"></script></head><body><pre class="dragon" data-still data-palette="${palette}">${escape(source)}</pre></body></html>`;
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
                () =>
                  document
                    .querySelector(".dragon-still")
                    ?.querySelector('[data-dragon="figure"], [data-dragon="judge"]') != null,
                undefined,
                { timeout: SETTLE },
              );
              await page.addScriptTag({ content: AXE });
              const checked = await page.evaluate(async () => {
                const still = document.querySelector(".dragon-still");
                const figure = still?.querySelector('[data-dragon="figure"]');
                const judge = still?.querySelector('[data-dragon="judge"]');
                const axe = (
                  window as unknown as {
                    axe: {
                      run: (
                        root: Document | Element,
                        options: { runOnly: { type: "rule"; values: string[] } },
                      ) => Promise<{
                        violations: {
                          nodes: {
                            target: string[];
                            any: {
                              data?: { fgColor?: string; bgColor?: string; contrastRatio?: number };
                            }[];
                          }[];
                        }[];
                      }>;
                    };
                  }
                ).axe;
                const report = await axe.run(still ?? document, {
                  runOnly: { type: "rule", values: ["color-contrast"] },
                });
                return {
                  figureGround:
                    figure instanceof SVGElement
                      ? getComputedStyle(figure).getPropertyValue("--bg").trim()
                      : null,
                  judgeGround:
                    judge instanceof HTMLElement
                      ? getComputedStyle(judge).getPropertyValue("--bg").trim()
                      : null,
                  violations: report.violations.flatMap((violation) =>
                    violation.nodes.map((node) => {
                      const data = node.any[0]?.data;
                      return {
                        target: node.target,
                        foreground: data?.fgColor ?? "",
                        background: data?.bgColor ?? "",
                        contrast: String(data?.contrastRatio ?? ""),
                      };
                    }),
                  ),
                };
              });
              results.push({
                palette,
                theme,
                example,
                figureGround: checked.figureGround,
                judgeGround: checked.judgeGround,
                expectedGround: paletteFor(palette, designOf(undefined))[theme].bg ?? "",
                violations: checked.violations,
              });
            } finally {
              await page.close();
            }
          }
        }
      } finally {
        await context.close();
      }
    }
    return results;
  } finally {
    await browser.close();
  }
});

describe("色味の axe-core 検査 (#4140)", () => {
  it("axe-color-contrast-try-and-judge", () => {
    const results = CHECKED.get();
    const wrongGround = results.flatMap((result) =>
      (
        [
          ["図", result.figureGround],
          ["判定の表", result.judgeGround],
        ] as [string, string | null][]
      ).flatMap(([target, ground]) =>
        ground === null || ground.toLowerCase() === result.expectedGround.toLowerCase()
          ? []
          : [
              `${result.palette} ${result.theme} ${result.example} ${target}: ${ground} / ${result.expectedGround}`,
            ],
      ),
    );
    const contrastFailures = results.flatMap((result) =>
      result.violations.map(
        (violation) =>
          `${result.palette} ${result.theme} ${result.example} ${violation.target.join(", ")} ${violation.foreground} / ${violation.background}: ${violation.contrast}`,
      ),
    );
    const failures = [...wrongGround, ...contrastFailures];
    expect(failures, `暗い側を含む図の地と color-contrast の違反\n${failures.join("\n")}`).toEqual(
      [],
    );
  });
});
