/**
 * 頁の`button`と`input`の指定がシミュレーション図のボタンと欄に入らない (#3965)。
 *
 * シミュレーション図のボタン (`.dg-act`) と欄 (`.dg-in`) は、帯の無い頁に直に置く部品なので、置いた頁の型の名前だけの指定を受ける。
 * シミュレーション図と場面のシミュレーション図を HTML に書き出して Chromium で開き、同じ頁で頁の CSS を足す前と後に全てのボタンと欄を測って比べる。
 * 頁を開いて測る仕事は file を読み込む段 (`at-load.ts`) で済ませ、件は測った値を確かめるだけにする (#3816)
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Page } from "playwright-core";
import { describe, expect, it } from "vitest";
import { LOOK } from "../src/look/values";
import { atLoad } from "./at-load";
import { exporter } from "./export-support";
import { fileChromium } from "./page-needs";
import { ACTION_LIMIT_MS, PAGE_LIMIT_MS, within } from "./page-wait";
import { parsedTry, SMALL_PARTS, smallTry } from "./try-support";
import { SAMPLE, SCENE_FIELD } from "./try-scenes-support";

const PAGE = "http://localhost/";
const WIDTH = 760;

/** 頁のボタンの指定。#3799 が帯のボタンで確かめた形に、字の間を足す */
const PAGE_BUTTON_CSS =
  "button{background:#e11d48;color:#fff;border:0;border-radius:999px;padding:12px 24px;font-size:18px;font-weight:700;text-transform:uppercase;min-height:48px;min-width:96px;box-shadow:0 3px 0 #9f1239;letter-spacing:4px}";
/** 頁の欄の指定 */
const PAGE_FIELD_CSS = "input,select{box-shadow:0 3px 0 #9f1239;text-transform:uppercase}";

/** 作る釦を機械の列の上に置き、手数料の欄を選ぶ欄にした小さな試す図。送る、作る、書き換えの帯の決める、閉じるの4種のボタンと、文字の欄と選ぶ欄を持つ */
const TRY_SOURCE = smallTry({
  parts: [
    ...SMALL_PARTS.map((line) =>
      line.startsWith("press ")
        ? "press build [from: pool, into: blocks, take: 3, at: blocks]"
        : line,
    ),
    "choose fee: 2, 4, 6, 7, 9",
  ],
});

/** ボタンか欄の計算値と描いた寸法 */
interface ControlLook {
  name: string;
  boxShadow: string;
  textTransform: string;
  letterSpacing: string;
  height: number;
  width: number;
}

/** 鍵盤で選んだボタンと、選んだ文字の欄の輪 */
interface Ring {
  button: { name: string; visible: boolean; style: string; width: string };
  field: { name: string; style: string; width: string };
}

/** 頁の中の試す図の全てのボタンと欄 */
interface Controls {
  buttons: ControlLook[];
  fields: ControlLook[];
}

/** 頁の中で、試す図の全てのボタン (`.dg-act`) と欄 (`.dg-in`) を測る */
const readControls = (page: Page): Promise<Controls> =>
  page.evaluate(() => {
    const round = (n: number): number => Math.round(n * 10) / 10;
    const read = (el: Element): ControlLook => {
      const style = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      const press = el.getAttribute("data-press");
      return {
        name:
          el.getAttribute("data-field") ??
          `${el.getAttribute("data-dragon") ?? ""}${press ? `:${press}` : ""}`,
        boxShadow: style.boxShadow,
        textTransform: style.textTransform,
        letterSpacing: style.letterSpacing,
        height: round(box.height),
        width: round(box.width),
      };
    };
    const player = document.querySelector('[data-dragon="player"]');
    return {
      buttons: [...(player?.querySelectorAll(".dg-act") ?? [])].map(read),
      fields: [...(player?.querySelectorAll(".dg-in") ?? [])].map(read),
    };
  });

/** 頁の頭に CSS を置き、描き直すまで待つ */
async function addPageCss(page: Page, css: string): Promise<void> {
  await page.addStyleTag({ content: css });
  await page.evaluate(
    () =>
      new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
}

/** 送るボタンを鍵盤で選んだ時の輪と、最初の文字の欄を選んだ時の輪を測る */
async function readRing(page: Page): Promise<Ring> {
  // 送るボタンの1つ前の欄から鍵盤で1つ進めると、ブラウザは送るボタンに鍵盤で選んだ印 (`:focus-visible`) を付ける
  await page.locator('form[data-dragon="ask"] [data-field="fee"]').focus();
  await page.keyboard.press("Tab");
  const button = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const style = el ? getComputedStyle(el) : null;
    return {
      name: el?.getAttribute("data-dragon") ?? "",
      visible: el?.matches(":focus-visible") ?? false,
      style: style?.outlineStyle ?? "",
      width: style?.outlineWidth ?? "",
    };
  });
  await page.locator('form[data-dragon="ask"] input[data-field="sender"]').focus();
  const field = await page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    const style = el ? getComputedStyle(el) : null;
    return {
      name: el?.getAttribute("data-field") ?? "",
      style: style?.outlineStyle ?? "",
      width: style?.outlineWidth ?? "",
    };
  });
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  return { button, field };
}

/** 原本を HTML に書き出した中身 */
async function htmlOf(diagram: unknown, name: string, design?: "classic"): Promise<string> {
  const exportDiagram = await exporter();
  const outDir = mkdtempSync(join(tmpdir(), "dragon-try-page-css-"));
  const exported = await exportDiagram(diagram, {
    outDir,
    name,
    formats: ["html"],
    lang: "ja",
    design,
  });
  expect(exported.files.html, `${name} を HTML に書き出していない`).toBeDefined();
  return readFileSync(exported.files.html ?? "", "utf8");
}

/** 幅 760 の Chromium で HTML を開いて `run` を回す */
async function withPage<T>(html: string, run: (page: Page) => Promise<T>): Promise<T> {
  const context = await within(
    (await fileChromium()).newContext({ viewport: { width: WIDTH, height: 1600 } }),
    ACTION_LIMIT_MS,
    "頁の文脈を作る",
  );
  context.setDefaultTimeout(ACTION_LIMIT_MS);
  const openAndRun = async (): Promise<T> => {
    const page = await context.newPage();
    await page.route("**/*", (route) =>
      route.request().url() === PAGE
        ? route.fulfill({ contentType: "text/html; charset=utf-8", body: html })
        : route.abort(),
    );
    await page.goto(PAGE);
    await page
      .locator('[data-dragon="player"] svg[data-dragon="figure"]')
      .filter({ visible: true })
      .waitFor({ state: "attached", timeout: ACTION_LIMIT_MS });
    await page.evaluate(() => document.fonts.ready);
    return run(page);
  };
  try {
    return await within(openAndRun(), PAGE_LIMIT_MS, "試す図の頁の仕事");
  } finally {
    await within(context.close(), ACTION_LIMIT_MS, "頁の文脈を閉じる").catch(() => undefined);
  }
}

/** 書き換えの帯を開いて置く。機械の列の o1 のチップを押す */
async function openEdit(page: Page): Promise<void> {
  await page.locator('svg[data-dragon="figure"] [data-chip="o1"]').first().click({ force: true });
  await page
    .locator('form[data-dragon="edit"]')
    .waitFor({ state: "visible", timeout: ACTION_LIMIT_MS });
}

const TRY_MEASURED = await atLoad(
  "試す図を書き出し、頁のボタンと欄の CSS を足す前と後で全てのボタンと欄を測る",
  async () => {
    const html = await htmlOf(parsedTry(TRY_SOURCE), "try", "classic");
    return withPage(html, async (page) => {
      await openEdit(page);
      const bare = await readControls(page);
      const bareRing = await readRing(page);
      await addPageCss(page, PAGE_BUTTON_CSS + PAGE_FIELD_CSS);
      const styled = await readControls(page);
      const styledRing = await readRing(page);
      return { bare, styled, bareRing, styledRing };
    });
  },
);

const SCENES_MEASURED = await atLoad(
  "場面の試す図を書き出し、頁のボタンと欄の CSS を足す前と後で選ぶ欄と送るボタンを測る",
  async () => {
    const html = await htmlOf(parsedTry(SAMPLE), "scenes");
    return withPage(html, async (page) => {
      const bare = await readControls(page);
      await addPageCss(page, PAGE_BUTTON_CSS + PAGE_FIELD_CSS);
      const styled = await readControls(page);
      return { bare, styled };
    });
  },
);

/** 影と大文字と字の間だけを取り出す */
const looks = (controls: ControlLook[]) =>
  controls.map(({ name, boxShadow, textTransform, letterSpacing }) => ({
    name,
    boxShadow,
    textTransform,
    letterSpacing,
  }));
/** 名前と寸法だけを取り出す */
const sizes = (controls: ControlLook[]) =>
  controls.map(({ name, height, width }) => ({ name, height, width }));

describe("頁の button と input の指定が試す図のボタンと欄に入らない (#3965)", () => {
  it("try-buttons-ignore-page-button-css", () => {
    const { bare, styled } = TRY_MEASURED.get();
    expect(
      bare.buttons.map((button) => button.name),
      "試す図に送る、作る、決める、閉じるのボタンが揃っていない",
    ).toEqual(expect.arrayContaining(["send", "press:build", "apply", "close"]));
    expect(
      looks(styled.buttons),
      "頁の button の指定が試す図のボタンの影か大文字か字の間を変えた",
    ).toEqual(looks(bare.buttons));
  });

  it("try-button-size-ignores-page-button-css", () => {
    const { bare, styled } = TRY_MEASURED.get();
    expect(
      bare.buttons.every((button) => button.height > 0 && button.width > 0),
      "試す図のボタンを測れない",
    ).toBe(true);
    expect(sizes(styled.buttons), "頁の button の指定が試す図のボタンの高さか幅を変えた").toEqual(
      sizes(bare.buttons),
    );
  });

  it("try-fields-ignore-page-input-css", () => {
    const { bare, styled } = TRY_MEASURED.get();
    expect(
      bare.fields.map((field) => field.name),
      "試す図に文字の欄と選ぶ欄が揃っていない",
    ).toEqual(expect.arrayContaining(["sender", "to", "amount", "fee"]));
    const pick = (controls: ControlLook[]) =>
      controls.map(({ name, boxShadow, textTransform, height }) => ({
        name,
        boxShadow,
        textTransform,
        height,
      }));
    expect(
      pick(styled.fields),
      "頁の input と select の指定が試す図の欄の影か大文字か高さを変えた",
    ).toEqual(pick(bare.fields));
  });

  it("try-scenes-controls-ignore-page-css", () => {
    const { bare, styled } = SCENES_MEASURED.get();
    expect(
      bare.fields.map((field) => field.name),
      "場面の試す図に場面を選ぶ欄が無い",
    ).toEqual([SCENE_FIELD]);
    expect(
      bare.buttons.map((button) => button.name),
      "場面の試す図に送るボタンが無い",
    ).toEqual(["send"]);
    expect(styled.buttons, "頁の button の指定が場面の試す図の送るボタンを変えた").toEqual(
      bare.buttons,
    );
    const pick = (controls: ControlLook[]) =>
      controls.map(({ name, boxShadow, textTransform, height, width }) => ({
        name,
        boxShadow,
        textTransform,
        height,
        width,
      }));
    expect(pick(styled.fields), "頁の input と select の指定が場面を選ぶ欄を変えた").toEqual(
      pick(bare.fields),
    );
  });

  it("try-controls-keep-bare-size", () => {
    const { bare } = TRY_MEASURED.get();
    const touch = LOOK.player.touch;
    expect(
      bare.buttons.find((button) => button.name === "send")?.height,
      "頁の CSS が無い時の送るボタンの高さ",
    ).toBe(touch);
    // 入力の帯の4つの欄と、書き換えの帯の量の欄
    expect(bare.fields.length, "入力の帯と書き換えの帯の欄が揃っていない").toBe(5);
    expect(
      bare.fields.map((field) => field.height),
      "頁の CSS が無い時の入力の帯と書き換えの帯の欄の高さ",
    ).toEqual(bare.fields.map(() => touch));
  });

  it("try-controls-keep-focus-ring", () => {
    const { bareRing, styledRing } = TRY_MEASURED.get();
    expect(bareRing.button.name, "鍵盤で送るボタンを選べない").toBe("send");
    expect(bareRing.button.visible, "鍵盤で選んだ送るボタンに選んだ印が付かない").toBe(true);
    expect(bareRing.button.style, "鍵盤で選んだ送るボタンに輪が無い").toBe("solid");
    expect(bareRing.button.width, "鍵盤で選んだ送るボタンの輪の太さ").toBe(
      `${LOOK.player.focus}px`,
    );
    expect(bareRing.field.name, "文字の欄を選べない").toBe("sender");
    expect(bareRing.field.style, "選んだ文字の欄に輪が無い").toBe("solid");
    expect(styledRing, "頁の CSS を足すと輪が変わった").toEqual(bareRing);
  });
});
