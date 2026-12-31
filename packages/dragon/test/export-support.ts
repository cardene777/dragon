/**
 * 書き出しの検査が共に使う道具 (#2986)。
 *
 * 入口は `@cardenelabs/dragon/export` (= `dist/export.js`) と命令 (`dist/cli.js`) から引く。
 * 入口がまだ出ていない時は「出ていない」と判定に出してから止める。
 *
 * 書き出した mp4 のコマは、画面なしの Chromium の中で読み戻す (WebCodecs と `mediabunny`)。
 * HTML に埋めた字の file が持つ字は、woff2 を sfnt に戻して HarfBuzz で数える。
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { Blob as HbBlob, Face } from "harfbuzzjs";
import type { Browser, Page } from "playwright-core";
import { expect, vi } from "vitest";
import { type Exported, type ExportOptions, type Format, type Ran, type RunPlace, runCli as spawnCli, withoutPlaywright } from "../../../test-support/prepare-tools";
import { fileChromium } from "./page-needs";
import { lendFileChromium } from "./shared-chromium";

export { type Exported, type ExportOptions, type Format, type Ran, type RunPlace, withoutPlaywright };
// 件の木を読む手助けは dist を読まない助けの file に置く。読む検査が dist を書く検査と数えられないため (#3763)
export { casesNamed } from "./case-support";

// 書き出しが起こす Chromium を、この file の検査の間は file で 1 つの Chromium に差し替える (#3599)
await lendFileChromium();

const require_ = createRequire(import.meta.url);
const fontverter = require_("fontverter") as {
  convert(buffer: Uint8Array, to: "sfnt"): Promise<Uint8Array>;
};

type ExportDiagram = (diagram: unknown, options: ExportOptions) => Promise<Exported>;

const ENTRY = "@cardenelabs/dragon/export";

export async function exporter(): Promise<ExportDiagram> {
  const mod = (await import(/* @vite-ignore */ ENTRY).catch(() => undefined)) as { exportDiagram?: ExportDiagram } | undefined;
  expect(mod?.exportDiagram, `exportDiagram が ${ENTRY} から出ていない`).toBeDefined();
  return mod?.exportDiagram as ExportDiagram;
}

// 命令の置き場は repo の根 (vitest を回す場所) から引く
const CLI = join(process.cwd(), "packages/dragon/dist/cli.js");

/** 書き出しの命令を起こした回数。件が命令を何回起こしたかを確かめる (#3424) */
let cliRuns = 0;
export const cliRunCount = (): number => cliRuns;

/** 書き出しの命令を子の Node の process で走らせる。落ちても投げずに終わり方を返す。起こし方は準備の段と同じ (`test-support/prepare-tools.ts`) */
export async function runCli(args: string[], place: RunPlace = {}): Promise<Ran> {
  cliRuns++;
  return spawnCli(args, place);
}

/**
 * 組み上がった書き出しの命令 (`dist/cli.js`) を、この process の中で渡した引数で 1 度走らせる。落ちても投げずに終わり方を返す (#3599)。
 * 子の Node のプロセスで起こすと、起こすだけで混んだ機械で 1 秒を超え、書き出しも file で 1 つの Chromium を借りられない。
 * 命令は読み込むと走り、終わると `process.exit` を呼ぶので、読み込み直す前に引数を差し替え、`process.exit` で終わり方を受け取る。
 * 標準出力と標準エラーは、子のプロセスで起こした時と同じく `console` の 1 回を 1 行にして改行で終える。
 * 環境変数と node の引数を変える場 (`RunPlace`) は子のプロセスにしか作れないので、それが要る件は `runCli` で起こす
 */
export async function runCliInProcess(args: string[]): Promise<Ran> {
  cliRuns++;
  vi.resetModules();
  const stdout: string[] = [];
  const stderr: string[] = [];
  const argv = process.argv;
  const log = vi.spyOn(console, "log").mockImplementation((...parts: unknown[]) => void stdout.push(parts.join(" ")));
  const error = vi.spyOn(console, "error").mockImplementation((...parts: unknown[]) => void stderr.push(parts.join(" ")));
  let exited: (code: number) => void = () => {};
  const ended = new Promise<number>((done) => {
    exited = done;
  });
  const exit = vi.spyOn(process, "exit").mockImplementation(((code?: number) => {
    exited(code ?? 0);
    return undefined as never;
  }) as typeof process.exit);
  process.argv = [argv[0] ?? process.execPath, "dragon", ...args];
  const lines = (written: string[]): string => written.map((line) => `${line}\n`).join("");
  try {
    await import(/* @vite-ignore */ pathToFileURL(CLI).href);
    return { code: await ended, stdout: lines(stdout), stderr: lines(stderr) };
  } finally {
    process.argv = argv;
    log.mockRestore();
    error.mockRestore();
    exit.mockRestore();
  }
}


/** file の頭の数バイトで形を見分ける */
export function formatOf(bytes: Buffer): Format | "unknown" {
  if (bytes.subarray(4, 8).toString("latin1") === "ftyp") return "mp4";
  if (bytes.subarray(0, 6).toString("latin1") === "GIF89a") return "gif";
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (/^<!doctype html>/i.test(bytes.subarray(0, 32).toString("utf8"))) return "html";
  if (/^<svg[\s>]/u.test(bytes.subarray(0, 8).toString("utf8"))) return "svg";
  return "unknown";
}

const MEDIABUNNY = join(dirname(require_.resolve("mediabunny")), "mediabunny.min.mjs");

/**
 * `http://localhost/` に頁を置いた Chromium で `run` を回す。WebCodecs は安全な頁でしか使えない。
 * `touch` の時は指で触る端末を模し、`(pointer: coarse)` が当たる (#3076)
 */
/**
 * 検査の file ごとに 1 つの Chromium (#3381)。頁を開くたびに起こし直すと 1 回ごとに 1 秒ほどかかる。
 * 頁ごとに別の context を作るので、頁の間で状態は混ざらない。
 * Chromium は初めて要った件が起こし、後処理で閉じず、file の process の終わりに Playwright が止める (`page-needs.ts`、#3424)
 */
const sharedBrowser = (): Promise<Browser> => fileChromium();
/** 書き出した HTML の頁を読み込んだ回数 (読み直しも数える)。件が頁を何度読み込んだかを確かめる (#3421) */
let loads = 0;
export const pageLoads = (): number => loads;

/** 頁の開き方。`extra` は頁が読む別の file、`touch` は指で触る端末を模す、`reducedMotion` は動きを嫌う設定で開く */
interface PageOptions {
  extra?: Record<string, Buffer>;
  touch?: boolean;
  reducedMotion?: boolean;
}

async function withPage<T>(
  html: string,
  viewport: { width: number; height: number },
  run: (page: Page) => Promise<T>,
  { extra = {}, touch = false, reducedMotion = false }: PageOptions = {},
): Promise<T> {
  // 動きを嫌う設定は頁を開く前に付ける。開いた後に付けて読み直すと、頁を 2 度読み込む (#3421)
  const context = await (await sharedBrowser()).newContext({ viewport, hasTouch: touch, ...(reducedMotion ? { reducedMotion: "reduce" as const } : {}) });
  try {
    const page = await context.newPage();
    page.on("load", () => {
      loads++;
    });
    await page.route("http://localhost/**", async (route) => {
      const path = new URL(route.request().url()).pathname;
      if (path === "/") return route.fulfill({ contentType: "text/html; charset=utf-8", body: html });
      if (path === "/mediabunny.js") return route.fulfill({ contentType: "text/javascript", body: readFileSync(MEDIABUNNY) });
      const body = extra[path];
      return body ? route.fulfill({ body }) : route.fulfill({ status: 404 });
    });
    await page.goto("http://localhost/");
    return await run(page);
  } finally {
    await context.close();
  }
}

export interface Frame {
  width: number;
  height: number;
  rgba: Buffer;
}

/** mp4 を読み戻し、長さに対する割合 (`0` が最初、`0.5` が真ん中) の時刻のコマを返す */
export async function decodeFrames(mp4: Buffer, fractions: number[]): Promise<Frame[]> {
  const html = `<!doctype html><script type="module">import * as mb from "/mediabunny.js"; window.mb = mb;</script>`;
  return withPage(
    html,
    { width: 320, height: 240 },
    async (page) => {
      await page.waitForFunction(() => "mb" in window);
      const out = await page.evaluate(async (fractions) => {
        const mb = (window as unknown as { mb: any }).mb;
        const data = await (await fetch("/video.mp4")).arrayBuffer();
        const input = new mb.Input({ source: new mb.BufferSource(data), formats: mb.ALL_FORMATS });
        const track = await input.getPrimaryVideoTrack();
        const duration: number = await input.computeDuration();
        const sink = new mb.CanvasSink(track, { poolSize: 0 });
        const frames: { width: number; height: number; rgba: string }[] = [];
        for (const f of fractions) {
          const wrapped = await sink.getCanvas(Math.min(duration * f, duration - 1e-3));
          const canvas = wrapped.canvas as HTMLCanvasElement;
          const pixels = (canvas.getContext("2d") as CanvasRenderingContext2D).getImageData(0, 0, canvas.width, canvas.height).data;
          let text = "";
          for (let i = 0; i < pixels.length; i += 0x8000) text += String.fromCharCode(...pixels.subarray(i, i + 0x8000));
          frames.push({ width: canvas.width, height: canvas.height, rgba: btoa(text) });
        }
        return frames;
      }, fractions);
      return out.map((frame) => ({ width: frame.width, height: frame.height, rgba: Buffer.from(frame.rgba, "base64") }));
    },
    { extra: { "/video.mp4": mp4 } },
  );
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 書き出した HTML を開いた時の言葉と、読み上げの名前と、寄って見せる時の全体図の札 (#3001) */
export interface PlayerWords {
  /** `<html>` の `lang` 属性 */
  htmlLang: string | null;
  prev: string | null;
  /** 動かしている間の止める釦 */
  pause: string | null;
  /** 押して止めた後の止める釦 */
  play: string | null;
  next: string | null;
  steps: string | null;
  overview: string | null;
  /** 全体図の札の描いた幅が、全体図の地の描いた幅の中に収まるか */
  overviewFits: boolean;
}

/** 書き出した HTML を `width` の幅で開いて読む。寄って見せる見せ方になる幅で開く */
/** 段ごとの段の番号の札の字、段の本文の帯の高さ、図の上端の位置 (px) */
export interface CaptionStep {
  step: string;
  bar: number;
  top: number;
}

const FIGURE = '[data-dragon="player"] svg[data-dragon="figure"]:visible';

/**
 * 書き出した HTML を動きを嫌う設定で幅 `width` で開き、段を 1 つずつ送って、段ごとの帯の高さと図の上端の位置を返す (#3049)。
 * 自動で送ると読む前に段が替わるので、止め絵を釦で送る
 */
export async function captionSteps(html: string, width: number): Promise<CaptionStep[]> {
  return withPage(
    html,
    { width, height: 2000 },
    async (page) => {
      const figure = page.locator(FIGURE);
      await figure.waitFor({ state: "visible" });
      await page.evaluate(() => document.fonts.ready);
      await page.locator('[data-dragon="restart"]').click();
      const count = await page.locator('[data-dragon="steps"] > li').count();
      const seen: CaptionStep[] = [];
      for (let s = 0; s < count; s++) {
        const label = `${String(s + 1).padStart(2, "0")}/${String(count).padStart(2, "0")}`;
        await page.waitForFunction(
          (label) => document.querySelector('[data-dragon="step-no"]')?.textContent === label,
          label,
        );
        seen.push(
          await figure.evaluate((svg) => {
            const bar = document.querySelector(".dg-bar")?.getBoundingClientRect();
            const root = svg.getRootNode();
            const edge =
              root instanceof ShadowRoot
                ? Number.parseFloat(getComputedStyle(root.host).borderTopWidth)
                : 0;
            return {
              step: document.querySelector('[data-dragon="step-no"]')?.textContent ?? "",
              bar: Math.round(bar?.height ?? -1),
              top: Math.round(svg.getBoundingClientRect().top - edge),
            };
          }),
        );
        if (s < count - 1) await page.locator('[data-dragon="next"]').click();
      }
      return seen;
    },
    { reducedMotion: true },
  );
}

/** 段の本文の帯の中の、釦、段の番号、今の段の題と本文の箱と、帯の左右の余白を除いた中身の左端と右端 (px、#3057) */
export interface CaptionLayout {
  inner: { left: number; right: number };
  buttons: Rect;
  no: Rect;
  title: Rect;
  body: Rect;
}

/** 書き出した HTML を動きを嫌う設定で幅 `width` で開き、1 段目の段の本文の帯の並べ方を読む (#3057) */
export async function captionLayout(html: string, width: number): Promise<CaptionLayout> {
  return withPage(
    html,
    { width, height: 2000 },
    async (page) => {
      await page.locator(FIGURE).waitFor({ state: "visible" });
      await page.evaluate(() => document.fonts.ready);
      await page.locator('[data-dragon="restart"]').click();
      return page.evaluate(() => {
        const rect = (selector: string): Rect => {
          const box = document.querySelector(selector)?.getBoundingClientRect();
          return {
            x: box?.x ?? Number.NaN,
            y: box?.y ?? Number.NaN,
            w: box?.width ?? Number.NaN,
            h: box?.height ?? Number.NaN,
          };
        };
        const bar = document.querySelector(".dg-bar");
        const box = bar?.getBoundingClientRect();
        const style = bar ? getComputedStyle(bar) : null;
        return {
          inner: {
            left: (box?.left ?? Number.NaN) + Number.parseFloat(style?.paddingLeft ?? "0"),
            right: (box?.right ?? Number.NaN) - Number.parseFloat(style?.paddingRight ?? "0"),
          },
          buttons: rect(".dg-play"),
          no: rect('[data-dragon="step-no"]'),
          title: rect('[data-dragon="step-title"]'),
          body: rect('[data-dragon="step-body"]'),
        };
      });
    },
    { reducedMotion: true },
  );
}

/**
 * 書き出した HTML を幅 `width` で開き、段を送る釦 (前、再生、次) の幅と高さを `幅x高さ` の形で読む (#3069)。
 * `touch` の時は指で触る端末を模して開く (#3076)
 */
export async function playerButtons(html: string, width: number, touch = false): Promise<string[]> {
  return withPage(
    html,
    { width, height: 2000 },
    async (page) => {
      await page.locator(FIGURE).waitFor({ state: "visible" });
      return page.evaluate(() =>
        [...document.querySelectorAll(".dg-btn")].map((button) => {
          const box = button.getBoundingClientRect();
          return `${Math.round(box.width)}x${Math.round(box.height)}`;
        }),
      );
    },
    { touch },
  );
}

export async function playerWords(html: string, width: number): Promise<PlayerWords> {
  return withPage(html, { width, height: 2000 }, async (page) => {
    const follow = page.locator('[data-dragon="player"] svg[data-view="follow"]:visible');
    const toggle = page.locator('[data-dragon="toggle"]');
    await page.locator(FIGURE).waitFor({ state: "visible" });
    if (!(await follow.isVisible())) await toggle.click();
    await follow.waitFor({ state: "visible" });
    const label = (name: string): Promise<string | null> =>
      page.locator(`[data-dragon="${name}"]`).getAttribute("aria-label");
    const pause = await label("toggle");
    const overview = await page.evaluate(() => {
      const figure = [
        ...document.querySelectorAll('[data-dragon="player"] svg[data-view="follow"]'),
      ].find((svg) => svg.getBoundingClientRect().width > 0);
      const text = figure?.querySelector<SVGTextElement>(".dg-mm-t");
      const ground = figure?.querySelector<SVGRectElement>(".dg-mm-bg");
      if (!text || !ground) return { text: null, fits: false };
      const t = text.getBBox();
      const g = ground.getBBox();
      return { text: text.textContent, fits: t.x >= g.x && t.x + t.width <= g.x + g.width };
    });
    await toggle.click();
    return {
      htmlLang: await page.evaluate(() => document.documentElement.getAttribute("lang")),
      prev: await label("prev"),
      pause,
      play: await label("toggle"),
      next: await label("next"),
      steps: await label("steps"),
      overview: overview.text,
      overviewFits: overview.fits,
    };
  });
}

export async function stillPageWords(html: string, width: number) {
  return withPage(html, { width, height: 2000 }, async (page) => {
    const figure = page.locator(FIGURE);
    await figure.waitFor({ state: "visible" });
    return {
      htmlLang: await page.locator("html").getAttribute("lang"),
      steps: await page.locator('[data-dragon="steps"]').getAttribute("aria-label"),
      view: await figure.getAttribute("data-view"),
      playback: await page.locator('[data-dragon="playback"] button:visible').count(),
      minimaps: await figure.locator(".dg-mm-t:visible").count(),
    };
  });
}

/** 書き出した HTML を `width` の幅で開き、隅の全体図の中身の四角 (CSS の px) を読む */
export async function miniWorld(html: string, width: number): Promise<Rect> {
  return withPage(html, { width, height: 2000 }, async (page) => {
    const world = page.locator("svg .dg-mm-world");
    await world.waitFor({ state: "attached" });
    const attr = async (name: string): Promise<number> => Number(await world.getAttribute(name));
    return { x: await attr("x"), y: await attr("y"), w: await attr("width"), h: await attr("height") };
  });
}

/** 段の数と、今の段の番号 (0 から) */
export interface StepState {
  count: number;
  now: number;
}

/** 畳んだ箱を押す前と後の段の数と今の段と、段の番号が見えるか (#3418) */
export interface Unfolded {
  before: StepState;
  after: StepState;
  numberShown: boolean;
}

/**
 * 書き出した配管の図の HTML を動きを嫌う設定で幅 `width` で開き、今の段が `at` 番目 (0 から) になるまで送ってから畳んだ箱を押す (#3418)。
 * 箱は止め絵の中で押せる所に在るとは限らないので、押した知らせを箱に直に送る
 */
export async function unfoldedSteps(html: string, width: number, at: number): Promise<Unfolded> {
  return withPage(html, { width, height: 2000 }, async (page) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await page.locator(FIGURE).waitFor({ state: "visible" });
    const state = (): Promise<StepState> =>
      page.evaluate(() => {
        const count = document.querySelectorAll('[data-dragon="steps"] > li').length;
        const shown = document.querySelector('[data-dragon="step-no"]')?.textContent ?? "";
        const now = Math.max(0, Number.parseInt(shown.split("/")[0] ?? "1", 10) - 1);
        return { count, now };
      });
    const count = await page.locator('[data-dragon="steps"] > li').count();
    for (let s = 0; s < count && (await state()).now !== at; s++) await page.locator('[data-dragon="next"]').click();
    const before = await state();
    await page.locator("[data-pipe-fold]").first().dispatchEvent("click");
    const after = await state();
    const numberShown = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>('[data-dragon="step-no"]');
      return (
        !!el && getComputedStyle(el).display !== "none" && (el.textContent ?? "").trim() !== ""
      );
    });
    return { before, after, numberShown };
  });
}

/**
 * 四角の中の濃い点の重心。全体図では今見ている所の枠だけが墨の色で描かれる。
 * 動画のコマは CSS の px の `scale` 倍で撮られている。
 */
export function inkCentroid(frame: Frame, rect: Rect, scale: number): { x: number; y: number; count: number } {
  let sx = 0;
  let sy = 0;
  let count = 0;
  const x0 = Math.ceil(rect.x * scale);
  const y0 = Math.ceil(rect.y * scale);
  const x1 = Math.floor((rect.x + rect.w) * scale);
  const y1 = Math.floor((rect.y + rect.h) * scale);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * frame.width + x) * 4;
      const level = ((frame.rgba[i] ?? 255) + (frame.rgba[i + 1] ?? 255) + (frame.rgba[i + 2] ?? 255)) / 3;
      if (level < 80) {
        sx += x;
        sy += y;
        count++;
      }
    }
  }
  return count ? { x: sx / count, y: sy / count, count } : { x: Number.NaN, y: Number.NaN, count };
}

/** HTML に埋めた字の file。`@font-face` ごとに、字の名前と中身と、範囲 (`unicode-range`) に載せた字を返す */
export function embeddedFonts(html: string): { family: string; woff2: Buffer; range: string[] }[] {
  const out: { family: string; woff2: Buffer; range: string[] }[] = [];
  for (const [, rule = ""] of html.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
    const family = /font-family:\s*["']?([^;"']+)/.exec(rule)?.[1]?.trim() ?? "";
    const data = /url\(\s*["']?data:font\/woff2;base64,([A-Za-z0-9+/=]+)/.exec(rule)?.[1];
    const range = (/unicode-range:\s*([^;}]*)/.exec(rule)?.[1] ?? "")
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part !== "")
      .map((part) => String.fromCodePoint(parseInt(part.replace(/^U\+/i, ""), 16)));
    if (data) out.push({ family, woff2: Buffer.from(data, "base64"), range });
  }
  return out;
}

/** 形を持たない字 (空白の類、書式の字、制御の字) か */
export const isBlank = (char: string): boolean => /^[\s\p{Cf}\p{Cc}]$/u.test(char);

/** SVG が字として描く字。要素と `<style>` を外し、字の参照を戻す。改行と字下げは数えない */
export function svgChars(svg: string): string[] {
  const text = svg
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&amp;/g, "&");
  return [...new Set(text)].filter((char) => char !== "\n" && char !== "\r" && char !== "\t").sort();
}

/** HTML に埋めた字の CSS。`@font-face` の並びをそのまま返す */
export const fontCssOf = (html: string): string => [...html.matchAll(/@font-face\s*\{[^}]*\}/g)].map((m) => m[0]).join("");

/**
 * HTML に埋めた字の file のうち、Chromium が読めない物 (#3212)。
 * 1 つずつ別の頁に置いて読ませ、読めない file を `<名前>: <字の名前> <字の範囲>` の形で返す。
 * 頁で同時に読ませると、範囲の重なる別の file が字を描き、読めない file が隠れる。
 */
export async function unreadableFonts(htmls: [string, string][]): Promise<string[]> {
  // file の Chromium を使う。見本ごとの件が起こし直すと、1 件ごとに 1 秒ほどかかる (#3381、#3421、#3424)
  const context = await (await sharedBrowser()).newContext();
  try {
    const page = await context.newPage();
    const out: string[] = [];
    for (const [name, html] of htmls) {
      for (const [rule] of html.matchAll(/@font-face\s*\{[^}]*\}/g)) {
        await page.setContent(`<style>${rule}</style>`);
        const failed = await page.evaluate(async () => {
          const [face] = [...document.fonts];
          if (!face) return "字の file を頁が読み込まない";
          try {
            await face.load();
            return "";
          } catch {
            return `${face.family} ${face.unicodeRange}`;
          }
        });
        if (failed) out.push(`${name}: ${failed}`);
      }
    }
    return out;
  } finally {
    await context.close();
  }
}

/** 字の file が持つ字 */
export async function fontChars(woff2: Buffer): Promise<Set<string>> {
  const sfnt = await fontverter.convert(woff2, "sfnt");
  const face = new Face(new HbBlob(new Uint8Array(sfnt)), 0);
  return new Set([...face.collectUnicodes()].map((code) => String.fromCodePoint(code)));
}

/** 同梱した字の package が描ける字か (`unicode.json` が並べる範囲のどれかに入るか) */
export function bundledCovers(char: string): boolean {
  const code = char.codePointAt(0) ?? -1;
  return ["@fontsource-variable/noto-sans-jp", "@fontsource-variable/jetbrains-mono"].some((name) => {
    const ranges = JSON.parse(readFileSync(require_.resolve(`${name}/unicode.json`), "utf8")) as Record<string, string>;
    return Object.values(ranges).some((list) =>
      list.split(",").some((part) => {
        const [from = "", to = from] = part.trim().replace(/^U\+/i, "").split("-");
        return code >= parseInt(from, 16) && code <= parseInt(to, 16);
      }),
    );
  });
}

/**
 * 書き出した HTML を開いて描かれる字。動いている時、止めた時 (釦の字が変わる)、
 * 狭い枠で寄って見せる時 (全体図の題が出る) の 3 つを合わせる。`<style>` の中身は描かれないので外す。
 */
export async function drawnText(html: string, detailKeys: readonly string[] = []): Promise<string> {
  return withPage(html, { width: 1280, height: 2000 }, async (page) => {
    const read = (): Promise<string> =>
      page.evaluate(() => {
        const root = document.querySelector('[data-dragon="player"]');
        if (!root) return "";
        const copy = root.cloneNode(true) as Element;
        copy.querySelectorAll("style").forEach((style) => style.remove());
        return copy.textContent ?? "";
      });
    await page.locator(FIGURE).waitFor({ state: "visible" });
    let detail = "";
    for (const key of detailKeys) {
      await page
        .locator(`.dg-detail [data-dt-hit^="${key}"]:visible`)
        .first()
        .dispatchEvent("click");
      const panel = page.locator(".dg-detail-panel:visible");
      detail += await panel.innerText();
      await panel.locator(".dg-detail-close").click();
    }
    const playing = await read();
    await page.locator('[data-dragon="toggle"]').click();
    const paused = await read();
    await page.setViewportSize({ width: 200, height: 2000 });
    await page
      .locator('[data-dragon="player"] svg[data-view="follow"]:visible')
      .waitFor({ state: "visible" });
    return detail + playing + paused + (await read());
  });
}

/** GIF の 1 コマ。`delay` は 1/100 秒、`dispose` は後始末の方法 (1 は前のコマを残す)、`table` は色の表の色の数 */
export interface GifFrame {
  delay: number;
  dispose: number;
  transparent?: number;
  table: number;
}

/**
 * GIF を块ごとに読み解く (#3115)。形が崩れていて最後の印 (`0x3b`) まで読めない時は投げる。
 * 色の表は大きさの欄 (3 bit) の通りに飛ばすので、欄と書いた色の数が食い違うと、続く块の印が読めずに投げる。
 */
export function readGif(bytes: Buffer): { width: number; height: number; frames: GifFrame[] } {
  let p = 0;
  const u8 = (): number => bytes[p++] as number;
  const u16 = (): number => u8() | (u8() << 8);
  const skipBlocks = (): void => {
    for (let n = u8(); n; n = u8()) p += n;
  };
  const head = bytes.subarray(0, 6).toString("latin1");
  if (head !== "GIF89a") throw new Error(`GIF の頭が ${head}`);
  p = 6;
  const width = u16();
  const height = u16();
  const screen = u8();
  p += 2;
  const global = screen & 0x80 ? 2 ** ((screen & 7) + 1) : 0;
  p += global * 3;
  const frames: GifFrame[] = [];
  let control: { delay: number; dispose: number; transparent?: number } | undefined;
  for (;;) {
    if (p >= bytes.length) throw new Error("GIF の最後の印 (0x3b) が無い");
    const intro = u8();
    if (intro === 0x3b) break;
    if (intro === 0x21) {
      const label = u8();
      if (label !== 0xf9) {
        skipBlocks();
        continue;
      }
      p++;
      const packed = u8();
      const delay = u16();
      const transparent = u8();
      if (u8() !== 0) throw new Error(`GIF のコマの長さの块が ${p - 1} byte 目で閉じない`);
      control = { delay, dispose: (packed >> 2) & 7, ...(packed & 1 ? { transparent } : {}) };
    } else if (intro === 0x2c) {
      p += 8;
      const packed = u8();
      const local = packed & 0x80 ? 2 ** ((packed & 7) + 1) : 0;
      p += local * 3;
      const minCode = u8();
      if (minCode < 2 || minCode > 8) throw new Error(`GIF の画素の符号の長さが ${minCode}`);
      skipBlocks();
      frames.push({ delay: control?.delay ?? 0, dispose: control?.dispose ?? 0, ...(control?.transparent === undefined ? {} : { transparent: control.transparent }), table: local || global });
      control = undefined;
    } else throw new Error(`GIF の ${p - 1} byte 目に知らない块の印 0x${intro.toString(16)}`);
  }
  return { width, height, frames };
}
