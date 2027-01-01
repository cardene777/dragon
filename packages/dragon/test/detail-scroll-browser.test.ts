import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import "./built-globals";
import { parseNotation } from "./all-kinds";
import { DETAIL_MENU } from "../src/look/detail-menu";
import type { mountDiagram, Player } from "../src/player";
import { atLoad } from "./at-load";
import { fileChromium } from "./page-needs";

const fixtures = [
  ["shop", "box:API", "APIの層"],
  ["field-layers", "box:checkout", "注文のしくみ"],
  ["library-loan", "box:loans", "貸し出し"],
  ["field-compare", "box:after", "後"],
] as const;

const playerScript = new URL("../dist/player.global.js", import.meta.url);

const ARTICLE = await atLoad("幅360pxの記事で図を押し、字と説明の欄を測る", async () => {
  const browser = await fileChromium();
  const page = await browser.newPage({
    viewport: { width: 900, height: 850 },
    reducedMotion: "reduce",
  });
  try {
    await page.route("**/*", (route) => route.abort());
    await page.setContent('<article style="width:360px"></article>');
    await page.addScriptTag({ content: readFileSync(playerScript, "utf8") });
    const measured = [];
    for (const [name, key, label] of fixtures) {
      const source = readFileSync(new URL(`../examples/${name}.dragon`, import.meta.url), "utf8");
      const parsed = parseNotation(source, { lang: "ja" });
      if (!parsed.ok) throw new Error(`${name}: ${JSON.stringify(parsed.errors)}`);
      const result = await page.evaluate(
        async ({ diagram, key, label }) => {
          const article = document.querySelector("article")!;
          article.style.width = "360px";
          const page = window as typeof window & {
            DragonPlayer?: { mountDiagram: typeof mountDiagram };
            fixture?: Player;
          };
          if (!page.DragonPlayer) throw new Error("配布物の図を置く関数が無い");
          page.fixture?.destroy();
          page.fixture = page.DragonPlayer.mountDiagram(article, diagram, {
            lang: "ja",
            theme: "light",
            controls: "one",
          });
          const view = article.querySelector<HTMLElement>(".dg-detail-view")!;
          const sheet = view.shadowRoot!;
          const panel = article.querySelector<HTMLElement>(".dg-detail-panel")!;
          const row = article.querySelector<HTMLElement>(".dg-bar")!;
          const hit = sheet.querySelector<SVGElement>(`[data-dt-hit="${key}"]`)!;
          const bounds = {
            scrollWidth: view.scrollWidth,
            clientWidth: view.clientWidth,
            bar: row.getBoundingClientRect().width,
          };
          const box = hit.querySelector(".dg-st,[data-picture-box]") ?? hit;
          const name = [...sheet.querySelectorAll<SVGTextElement>("text")].find(
            (text) => text.textContent === label,
          );
          const font = name
            ? parseFloat(getComputedStyle(name).fontSize) * (name.getScreenCTM()?.a ?? 0)
            : 0;
          view.scrollLeft = 24;
          const saved = view.scrollLeft;
          hit.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true }));
          const visible = () => {
            const bounds = box.getBoundingClientRect();
            const rect =
              bounds.width > view.clientWidth && name ? name.getBoundingClientRect() : bounds;
            const pane = view.getBoundingClientRect();
            return rect.left >= pane.left - 1 && rect.right <= pane.right + 1;
          };
          const selectedVisible = visible();
          const panelWidth = panel.getBoundingClientRect().width;
          panel.querySelector<HTMLButtonElement>(".dg-detail-close")!.click();
          const restored = view.scrollLeft;
          article.style.width = "600px";
          await new Promise<void>((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          );
          return {
            ...bounds,
            font,
            selectedVisible,
            panelWidth,
            saved,
            restored,
            wide: view.hasAttribute("data-detail-scroll"),
          };
        },
        { diagram: parsed.diagram, key, label },
      );
      measured.push({ name, result });
    }
    return measured;
  } finally {
    await page.close();
  }
});

it("keeps diagram names readable inside a 360px article and keeps its panel in the article", () => {
  for (const { name, result } of ARTICLE.get()) {
    expect(result.scrollWidth, name).toBeGreaterThan(result.clientWidth);
    expect(result.font, name).toBeGreaterThanOrEqual(DETAIL_MENU.readableName);
    expect(result.panelWidth, name).toBe(360);
    expect(result.bar, name).toBe(360);
    expect(result.selectedVisible, name).toBe(true);
    expect(result.restored, name).toBe(result.saved);
    expect(result.wide, name).toBe(false);
  }
});
