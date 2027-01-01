import type {} from "./all-kinds";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseNotation } from "@cardenelabs/dragon";
import { describe, expect, it } from "vitest";
import { atLoad } from "./at-load";
import { fileChromium } from "./page-needs";

const samples = [
  "canton-checks",
  "canton-network",
  "checkout-lanes",
  "multisig",
  "reply-ways",
  "stock-reserve",
  "tx-block",
  "purchase-shoes",
] as const;
const player = fileURLToPath(new URL("../dist/player.global.js", import.meta.url));

async function inspect(width: number, sample: (typeof samples)[number], lang: "ja" | "en") {
  const browser = await fileChromium();
  const page = await browser.newPage({
    viewport: { width, height: 850 },
    reducedMotion: "reduce",
  });
  try {
    await page.route("**/*", (route) => route.abort());
    await page.setContent('<main id="diagram" style="min-width:0"></main>');
    await page.addScriptTag({ path: player });
    const notation = readFileSync(
      new URL(`../examples/${sample}${lang === "en" ? ".en" : ""}.dragon`, import.meta.url),
      "utf8",
    );
    const parsed = parseNotation(notation, { lang });
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
    await page.evaluate(
      ({ diagram, lang }) => {
        const runtime = (
          window as typeof window & {
            DragonPlayer: {
              mountDiagram(
                host: HTMLElement,
                diagram: unknown,
                options: { lang: "ja" | "en" },
              ): unknown;
            };
          }
        ).DragonPlayer;
        runtime.mountDiagram(document.querySelector<HTMLElement>("#diagram")!, diagram, {
          lang,
        });
      },
      { diagram: parsed.diagram, lang },
    );
    const canvas = page.locator(".dg-detail-view");
    await canvas.waitFor();
    const targets = canvas.locator("[data-dt-hit]");
    const keys = await targets.evaluateAll((elements) => [
      ...new Set(elements.map((el) => el.getAttribute("data-dt-hit")!)),
    ]);
    expect(keys.length).toBeGreaterThan(0);
    if (sample === "reply-ways") expect(keys).toHaveLength(8);
    if (width === 390)
      await page.waitForFunction(
        () => {
          const view = document.querySelector(".dg-detail-view");
          return view !== null && view.scrollWidth > view.clientWidth;
        },
        undefined,
        { timeout: 1000 },
      );
    const names = await canvas.locator("text.dg-picture-name").evaluateAll((texts) =>
      texts.flatMap((text) => {
        if (!(text instanceof SVGTextElement) || !(text.textContent ?? "").trim()) return [];
        const drawn = text.getScreenCTM();
        if (!drawn) return [];
        return [
          {
            name: text.textContent,
            px: parseFloat(getComputedStyle(text).fontSize) * Math.hypot(drawn.a, drawn.b),
          },
        ];
      }),
    );
    for (const name of names) expect(name.px, name.name ?? "").toBeGreaterThanOrEqual(10.5);

    for (const input of await page.locator("select.dg-in").all()) {
      const largest = await input.evaluate((el) => {
        const select = el as HTMLSelectElement;
        const style = getComputedStyle(select);
        const canvas = select.ownerDocument.createElement("canvas");
        const measure = canvas.getContext("2d")!;
        measure.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const inset =
          parseFloat(style.paddingLeft) +
          parseFloat(style.paddingRight) +
          parseFloat(style.borderLeftWidth) +
          parseFloat(style.borderRightWidth);
        return (
          Math.max(
            ...Array.from(select.options, (option) => measure.measureText(option.text).width),
          ) + inset
        );
      });
      const bounds = await input.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.width).toBeGreaterThanOrEqual(largest);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    }

    const panel = page.locator(".dg-detail-panel");
    for (const key of keys) {
      const available = canvas.locator(`[data-dt-hit=${JSON.stringify(key)}]`);
      const point = await available.evaluateAll((elements, name) => {
        for (const element of elements) {
          if (!(element instanceof SVGGraphicsElement)) continue;
          element.scrollIntoView({ block: "nearest", inline: "center" });
          const matrix = element.getScreenCTM();
          if (!matrix) continue;
          const region = element.getRootNode() as ShadowRoot;
          const box = element.getBBox();
          const positions =
            element instanceof SVGPathElement
              ? Array.from({ length: 19 }, (_, index) =>
                  element.getPointAtLength(((index + 1) / 20) * element.getTotalLength()),
                )
              : [new DOMPoint(box.x + box.width / 2, box.y + box.height / 2)];
          for (const position of positions) {
            const { x, y } = position.matrixTransform(matrix);
            if (
              region
                .elementFromPoint(x, y)
                ?.closest("[data-dt-hit]")
                ?.getAttribute("data-dt-hit") === name
            )
              return { x, y };
          }
        }
      }, key);
      expect(point, `${key} をマウスで押せる座標`).toBeDefined();
      await page.mouse.click(point!.x, point!.y);
      expect(await panel.isVisible()).toBe(true);
      await page.keyboard.press("Escape");
      expect(await panel.isVisible()).toBe(false);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  } finally {
    await page.close();
  }
}

const widths = [390, 1561] as const;
const measured = new Map<number, { sample: string; lang: string; result: { get(): void } }[]>();
for (const width of widths) {
  const cases = [];
  for (const sample of samples) {
    for (const lang of ["ja", "en"] as const) {
      const result = await atLoad(`幅${width}pxで${sample}の${lang}版を操作する`, () =>
        inspect(width, sample, lang),
      );
      cases.push({ sample, lang, result });
    }
  }
  measured.set(width, cases);
}

describe.for(widths)("試す図と購入の図 幅%i", (width) => {
  it.for(measured.get(width)!)("$sample $lang", ({ result }) => result.get());
});
