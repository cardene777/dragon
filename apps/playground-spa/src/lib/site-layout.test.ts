import { join } from "node:path";
import { resolvePalette } from "@cardenelabs/dragon/site";
import { expect, it } from "vitest";

import { atLoad } from "../../../../packages/dragon/test/at-load";
import { fileChromium } from "../../../../packages/dragon/test/page-needs";
import { ACTION_LIMIT_MS, PAGE_LIMIT_MS, within } from "../../../../packages/dragon/test/page-wait";
import { BASE, builtDir } from "./playground-support";

type Page = Awaited<ReturnType<Awaited<ReturnType<typeof fileChromium>>["newPage"]>>;

const SITE = `http://localhost${BASE}`;

async function withPage<T>(width: number, read: (page: Page) => Promise<T>): Promise<T> {
  const dir = builtDir();
  const page = await within(
    (await fileChromium()).newPage({
      viewport: { width, height: 900 },
      colorScheme: "light",
      locale: "ja-JP",
    }),
    ACTION_LIMIT_MS,
    "見本帳の頁を作る",
  );
  page.setDefaultTimeout(ACTION_LIMIT_MS);
  page.setDefaultNavigationTimeout(ACTION_LIMIT_MS);
  await page.route("**/*", (route) => {
    const url = route.request().url();
    if (!url.startsWith(SITE)) return route.abort();
    const path = new URL(url).pathname.slice(BASE.length);
    const file = route.request().isNavigationRequest() ? "index.html" : path;
    return route.fulfill({ path: join(dir, file) });
  });
  try {
    return await within(read(page), PAGE_LIMIT_MS, "見本帳の頁を測る");
  } finally {
    await within(page.context().close(), ACTION_LIMIT_MS, "頁の文脈を閉じる").catch(
      () => undefined,
    );
  }
}

const HEADER = await atLoad("ヘッダーとスマートフォンのメニューを読む", () =>
  withPage(1280, async (page) => {
    await page.goto(SITE);
    const theme = page.locator('[data-site="theme"]');
    await theme.waitFor();
    const desktopPalette = await page.locator('[data-site="palette"]').count();
    const desktopTheme = await theme.isVisible();
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('[data-site="menu"]').click();
    await page.locator('[data-site="sheet"]').waitFor();
    return {
      desktopPalette,
      desktopTheme,
      mobilePalette: await page.locator('[data-site="sheet-palette"]').count(),
      mobileTheme: await theme.isVisible(),
    };
  }),
);

const SITE_COLOR = await atLoad("以前の色味が残っている端末で地の色を読む", () =>
  withPage(1280, async (page) => {
    await page.addInitScript(() => localStorage.setItem("dragon-site-palette", "paper"));
    await page.goto(SITE);
    await page.locator('[data-site="header"]').waitFor();
    return page
      .locator("html")
      .evaluate((root) => getComputedStyle(root).getPropertyValue("--d-bg").trim());
  }),
);

const PART = await atLoad("画面を5つの幅に変え、部品の図の枠を測る", () =>
  withPage(1280, async (page) => {
    await page.goto(`${SITE}catalog/part/box`);
    const player = page.locator(".catalog-part-figure .catalog-part-stage .dg-player").first();
    await player.waitFor();
    const frames = [];
    for (const width of [1280, 1201, 1200, 861, 390]) {
      await page.setViewportSize({ width, height: 900 });
      frames.push({ width, figure: await player.evaluate((element) => element.clientWidth) });
    }
    return frames;
  }),
);

const SCENES = await atLoad("場面と入力の欄を持つ部品の図を測る", () =>
  withPage(1280, async (page) => {
    const frames = [];
    for (const part of ["queue", "scene"]) {
      await page.goto(`${SITE}catalog/part/${part}`);
      const art = page.locator(".catalog-part-figure .dg-frame > svg").first();
      await art.waitFor();
      frames.push(
        await art.evaluate((element, name) => {
          const frame = element.parentElement!;
          return { name, art: element.getBoundingClientRect().width, frame: frame.clientWidth };
        }, part),
      );
    }
    return frames;
  }),
);

const HOME = await atLoad("概要の見本の箱と線の名前を測る", () =>
  withPage(1280, async (page) => {
    await page.goto(SITE);
    await page.locator('[data-home="llm"]').scrollIntoViewIfNeeded();
    const stage = page.locator(".home-llm-stage");
    const overview = stage.locator(".dg-detail-view");
    const samples = [];
    for (const lang of ["ja", "en"] as const) {
      if (lang === "en") await page.locator('[data-site="lang-en"]').click();
      await page.locator(`html[lang="${lang}"]`).waitFor();
      const code = page.locator('[data-home="llm-json"]');
      const input = JSON.parse(await code.innerText()) as {
        title: string;
        rows: string[][];
        steps: { lines: { text: string }[] }[];
      };
      const art = overview.locator(`svg[data-dragon="figure"][aria-label="${input.title}"]`);
      await art.waitFor();
      await page.evaluate(() => document.fonts.ready);
      const labels = input.steps.flatMap((step) => step.lines.map((line) => line.text));
      const measured = await art.evaluate((element, names) => {
        const view = (element.getRootNode() as ShadowRoot).host;
        const art = element.getBoundingClientRect();
        const boxes = [...element.querySelectorAll("[data-dt-hit^='box:']")].map((box) =>
          (box.querySelector(".dg-st, [data-picture-box]") ?? box).getBoundingClientRect(),
        );
        const labels = [...element.querySelectorAll("text")].filter((text) =>
          names.includes(text.textContent ?? ""),
        );
        return {
          artWidth: art.width,
          viewWidth: view.clientWidth,
          scrollWidth: view.scrollWidth,
          boxes: boxes.length,
          labels: labels.length,
          overlaps: labels.flatMap((label) => {
            const { left, right, top, bottom } = label.getBoundingClientRect();
            return boxes.some(
              (box) => left < box.right && box.left < right && top < box.bottom && box.top < bottom,
            )
              ? [label.textContent]
              : [];
          }),
        };
      }, labels);
      const codeFits = await code.evaluate((element) => element.scrollWidth <= element.clientWidth);
      samples.push({ lang, rows: input.rows, codeFits, ...measured });
    }
    return samples;
  }),
);

it("fits the JSON example and its two-row diagram in the desktop columns", () => {
  for (const sample of HOME.get()) {
    expect(sample.rows, sample.lang).toEqual([
      ["phone", "store"],
      ["page", "small"],
    ]);
    expect(sample.artWidth, sample.lang).toBeGreaterThan(0);
    expect(sample.artWidth, sample.lang).toBeLessThanOrEqual(sample.viewWidth + 1);
    expect(sample.scrollWidth, sample.lang).toBeLessThanOrEqual(sample.viewWidth + 1);
    expect(sample.boxes, sample.lang).toBe(4);
    expect(sample.labels, sample.lang).toBe(3);
    expect(sample.overlaps, sample.lang).toEqual([]);
    expect(sample.codeFits, sample.lang).toBe(true);
  }
});

it("keeps the theme button and removes palette buttons from the header and mobile menu", () => {
  expect(HEADER.get()).toEqual({
    desktopPalette: 0,
    desktopTheme: true,
    mobilePalette: 0,
    mobileTheme: true,
  });
});

it("paints the site with handwritten colors even if a paper palette is saved", () => {
  expect(SITE_COLOR.get()).toBe(resolvePalette("handwritten").light.page);
});

it("keeps part figures at least 600px wide down to 861px and preserves narrow mobile frames", () => {
  for (const { width, figure } of PART.get()) {
    if (width === 390) expect(figure, `${width}px`).toBeLessThan(600);
    else expect(figure, `${width}px`).toBeGreaterThanOrEqual(600);
  }
});

it("shrinks wide simulation figures to the part page frame", () => {
  for (const { name, art, frame } of SCENES.get()) {
    expect(art, name).toBeGreaterThan(0);
    expect(art, name).toBeLessThanOrEqual(frame + 1);
  }
});
