import type {} from "./all-kinds";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { atLoad } from "./at-load";
import { fileChromium } from "./page-needs";
import { ACTION_LIMIT_MS } from "./page-wait";

const source = readFileSync(new URL("../examples/page-layers.dragon", import.meta.url), "utf8");
const logos = (svg: string) =>
  [...svg.matchAll(/href="(data:image\/svg\+xml,[^"]+)"/gu)].map((match) => match[1]);

const pictures = await atLoad("render the layer diagram through all four entries", async () => {
  const full = await import("../src/index");
  const parsed = full.parseNotation(source);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.errors));
  const plain = logos(full.renderDiagram(parsed.diagram).svg);
  await full.loadInfoLogos(parsed.diagram);
  const expected = logos(full.renderDiagram(parsed.diagram).svg);

  vi.resetModules();
  const { exportDiagram } = await import("../src/export/index");
  const directory = mkdtempSync(join(tmpdir(), "dragon-logos-"));
  let exported: ReturnType<typeof logos>;
  try {
    const rendered = await exportDiagram(parsed.diagram, {
      outDir: directory,
      name: "layers",
      formats: ["svg"],
    });
    exported = logos(readFileSync(rendered.files.svg!, "utf8"));
  } finally {
    rmSync(directory, { recursive: true });
  }

  vi.resetModules();
  const { embedPageWith } = await import("../src/export/embed");
  const escaped = source.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  const page = `<pre class="dragon" data-still>${escaped}</pre><script src="/dist/cdn/dragon.js"></script>`;
  const embedded = logos(embedPageWith(page, "")!);

  vi.resetModules();
  const { loadInfoLogos, sourceInfo } = await import("../src/export/load-info-logos");
  const lazy = await import("../src/render/svg");
  const unloaded = logos(lazy.renderDiagram(parsed.diagram).svg);
  await loadInfoLogos(sourceInfo(source));
  const loaded = logos(lazy.renderDiagram(parsed.diagram).svg);
  return { expected, exported, embedded, unloaded, loaded, plain };
});

it("uses the same layer logos in the full entry, SVG export, embedded still, and lazy entry", () => {
  const { expected, exported, embedded, unloaded, loaded, plain } = pictures.get();
  expect(expected).toHaveLength(8);
  expect(plain).toHaveLength(0);
  expect(exported).toEqual(expected);
  expect(embedded).toEqual(expected);
  expect(unloaded).toHaveLength(0);
  expect(loaded).toEqual(expected);
});

it("keeps the logo drawings out of the full and embed entry bundles", () => {
  for (const name of ["index.js", "embed.js"]) {
    const text = readFileSync(new URL(`../dist/${name}`, import.meta.url), "utf8");
    expect(text.match(/data:image\/svg\+xml,%3Csvg/giu)?.length ?? 0, name).toBeLessThan(100);
    expect(text.length, name).toBeLessThan(8_000_000);
  }
});

const PAGE = "http://localhost/";
const CDN = `${PAGE}cdn/`;
const files = new URL("../dist/cdn/", import.meta.url);
const LOGOS = `${PAGE}logos/`;

const result = await atLoad(
  "open the first explanation before the logo download ends",
  async () => {
    const browser = await fileChromium();
    const context = await browser.newContext({
      viewport: { width: 1500, height: 900 },
      reducedMotion: "reduce",
    });
    context.setDefaultTimeout(ACTION_LIMIT_MS);
    const page = await context.newPage();
    let allowLogos!: () => void;
    const logosReady = new Promise<void>((resolve) => {
      allowLogos = resolve;
    });
    let requested = 0;
    try {
      await context.route("**/*", async (route) => {
        const url = route.request().url();
        if (url === PAGE)
          return route.fulfill({
            contentType: "text/html; charset=utf-8",
            body: `<!doctype html><script type="module" src="${CDN}dragon.js"></script>
<pre class="dragon">architecture Shop
box browser as Browser
box store as Store
info store Technology: Stripe
step Order
  browser -> store: Pay
</pre>`,
          });
        if (url.startsWith(LOGOS)) {
          requested++;
          await logosReady;
          return route.fulfill({
            contentType: "text/javascript",
            body: readFileSync(
              new URL(`../dist/logos/${url.slice(LOGOS.length)}`, import.meta.url),
            ),
          });
        }
        if (!url.startsWith(CDN)) return route.abort();
        const name = url.slice(CDN.length);
        return route.fulfill({
          contentType: name.endsWith(".js") ? "text/javascript" : "application/json",
          body: readFileSync(new URL(name, files)),
        });
      });
      await page.goto(PAGE, { waitUntil: "domcontentloaded" });
      await page
        .locator('.dg-player svg[data-dragon="figure"]')
        .filter({ visible: true })
        .waitFor();
      await page.locator('[data-dt-hit="box:store"]').filter({ visible: true }).first().click();
      const panel = page.locator(".dg-detail-panel");
      const chip = panel.locator(".dg-detail-info-chip").getByText("Stripe", { exact: true });
      await chip.waitFor();
      const bounds = () =>
        chip.evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element.lastChild!);
          const text = range.getBoundingClientRect();
          const rect = element.closest(".dg-detail-panel")!.getBoundingClientRect();
          return { x: text.x, y: text.y, width: text.width, height: rect.height };
        });
      const before = await bounds();
      const pending = await chip.locator("[data-logo-pending]").count();
      allowLogos();
      await chip.locator("img").waitFor();
      return { before, after: await bounds(), pending, requested, title: await panel.innerText() };
    } finally {
      allowLogos();
      await context.close();
    }
  },
);

it("draws and opens the first explanation while its logo is pending", () => {
  const seen = result.get();
  expect(seen.pending).toBe(1);
  expect(seen.requested).toBe(1);
  expect(seen.title).toContain("Technology");
});

it("fills the logo slot without moving the label or changing panel height", () => {
  const seen = result.get();
  expect(seen.after).toEqual(seen.before);
});
