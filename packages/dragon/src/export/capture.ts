/**
 * 画面なしの Chromium で、頁と同じ描画を時刻を止めて 1 コマずつ撮る。
 *
 * 時刻は頁の止め絵と同じく、図の `--play` を `paused` にし、`--at` に秒を入れて止める。
 * 撮ったコマは同じ頁の中で詰める。詰める処理とコマの計画は書き出す入口と同じ物 (`film.ts`) を使う (#3644)。
 * mp4 は WebCodecs で H.264 にして `mediabunny` で箱に入れ、GIF は `gifenc` で詰める。
 * WebCodecs は安全な頁でしか使えないので、頁は `http://localhost/` に置く。
 *
 * HTML で描く図 (判定の表、#3879) は、書き出す絵の形 (例を帯に置いた SVG、#3891) を撮る頁で描いた大きさを測り、窓をその大きさにする (#3923)。
 * 絵は時刻で動かず、根の `style` に色の変数を持つので、時刻を止める `style` を足さない。
 * 時刻の代わりに段を図に書き (種類の部品の `html.show`)、印の移り変わり (`transition`) を止めて、撮る時刻で絵がぶれないようにする。
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { Browser, Page } from "playwright-core";
import type { NotationLang } from "../words";
import { rewindAnimations } from "../render/seek";
import { FILM_SCALE, type FilmBox, type FilmPlan, type FilmSize, makeFilm, stepAt } from "./film";

const require_ = createRequire(import.meta.url);
/** 頁に読ませる詰める道具。どちらも 1 file の ES module */
const SCRIPTS: Record<string, string> = {
  "/mediabunny.js": join(dirname(require_.resolve("mediabunny")), "mediabunny.min.mjs"),
  "/gifenc.js": require_.resolve("gifenc/dist/gifenc.esm.js"),
};

const INSTALL_ADD = "`pnpm add -D playwright-core`";
const INSTALL_CHROMIUM = "`pnpm exec playwright-core install chromium`";

/** 書き出す道具が無い時の断りの文。言葉ごとに持つ (#3003) */
const LAUNCH_TEXT: Record<NotationLang, { missing: string; cannotLaunch: string; install: string }> = {
  ja: {
    missing: "書き出しには playwright-core が要る。",
    cannotLaunch: "Chromium を起動できない。",
    install: `${INSTALL_ADD} で入れ、${INSTALL_CHROMIUM} で Chromium を入れる`,
  },
  en: {
    missing: "Exporting needs playwright-core. ",
    cannotLaunch: "Cannot launch Chromium. ",
    install: `Install playwright-core with ${INSTALL_ADD} and Chromium with ${INSTALL_CHROMIUM}`,
  },
};

/** 撮る頁が字の file を読めない時の断りの文。読めない file を `"<字の名前>" <字の範囲>` で並べて名指す (#3212) */
const FONT_TEXT: Record<NotationLang, (faces: string[]) => string> = {
  ja: (faces) => `書き出しに埋め込むフォントのファイルを Chromium が読めない (${faces.join("、")})`,
  en: (faces) => `Chromium cannot read the font files embedded in the export (${faces.join("; ")})`,
};

/** 画面なしの Chromium を起こす。起こせない時は、渡した言葉で入れ方を添えて断る */
export async function launch(lang: NotationLang): Promise<Browser> {
  const text = LAUNCH_TEXT[lang];
  let chromium: (typeof import("playwright-core"))["chromium"];
  try {
    ({ chromium } = await import("playwright-core"));
  } catch {
    throw new Error(`${text.missing}${text.install}`);
  }
  try {
    return await chromium.launch({ args: ["--disable-gpu", "--disable-threaded-animation"] });
  } catch (error) {
    throw new Error(`${text.cannotLaunch}${text.install} (${String(error).split("\n")[0]})`);
  }
}

/** 図の SVG の大きさ (CSS の px) */
export function sizeOf(svg: string): { width: number; height: number } {
  const [, width = "0", height = "0"] =
    /^<svg\b[^>]*?\swidth="(\d+(?:\.\d+)?)"\s+height="(\d+(?:\.\d+)?)"/.exec(svg) ?? [];
  return { width: Number(width), height: Number(height) };
}

/** HTML で描く図を撮る時に、段を図に書く処理と段の始まりの時刻 (#3923) */
export interface HtmlFigure {
  /** 段 `step` (0 から数える) を図の根に書く。種類の部品の `html.show` を字の並びにして撮る頁へ送るので、外の名前を読まない関数にする */
  show(this: void, figure: HTMLElement | SVGElement, step: number): void;
  /** 段ごとの始まりの時刻 (秒) */
  starts: number[];
}

export interface Stage {
  page: Page;
  width: number;
  height: number;
  /** HTML で描く図の時だけ持つ */
  html?: HtmlFigure;
}

type CaptureWindow = Window & {
  __rewind: typeof rewindAnimations;
  __animatedSvg?: SVGElement;
};

/** HTML で描く図を置く頁の地。中身の幅に縮めて描いた大きさを測り、印の移り変わりを止める */
const HTML_STAGE = "body{width:max-content}*{transition:none!important}";

/**
 * 図 1 枚を置いた頁を開き、字が読み込まれるまで待つ。`body` は頁の地の CSS。
 * 図は置く前から止めておく。置いてから止めると、止めるまでに進んだ分だけ毎回絵がずれる。
 * 字の file を 1 つでも読めない時は、読めない file を `lang` の言葉で名指して断る。
 * HTML で描く図 (`figure` を渡した時) は、字を読み込んだ後に描いた大きさを測り、窓をその大きさにする (#3923)
 */
export async function stage(
  browser: Browser,
  svg: string,
  fontCss: string,
  body: string,
  lang: NotationLang,
  figure?: HtmlFigure,
  viewport?: { width: number; height: number },
): Promise<Stage> {
  // HTML の図は窓の幅に依らず中身の幅で描くので、測るまでの窓の大きさは描き方を変えない
  const size = viewport ?? (figure ? { width: 800, height: 600 } : sizeOf(svg));
  const width = Math.ceil(size.width);
  const height = Math.ceil(size.height);
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: FILM_SCALE,
  });
  const paused = figure
    ? svg
    : svg.replace(/^<svg\b[^>]*>/u, (open) =>
        /\sstyle="/u.test(open)
          ? open.replace(/\sstyle="/u, ' style="--play:paused;--at:0;')
          : open.replace(/^<svg\b/u, '<svg style="--play:paused;--at:0"'),
      );
  const html =
    `<!doctype html><html><head><meta charset="utf-8"><style>${fontCss}html,body{margin:0}body{${body}}svg{display:block}${figure ? HTML_STAGE : ""}</style>` +
    `<script type="module">import * as mb from "/mediabunny.js";import * as gif from "/gifenc.js";window.__tools={mb,gif};</script></head><body>${paused}</body></html>`;
  await page.route("http://localhost/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/") return route.fulfill({ contentType: "text/html; charset=utf-8", body: html });
    const script = SCRIPTS[path];
    return script ? route.fulfill({ contentType: "text/javascript", body: readFileSync(script) }) : route.fulfill({ status: 404 });
  });
  await page.goto("http://localhost/");
  await page.waitForFunction(() => "__tools" in window);
  await page.evaluate(`window.__rewind = ${rewindAnimations.toString()};`);
  const unreadable = await page.evaluate(async () => {
    const faces: FontFace[] = [];
    document.fonts.forEach((face) => faces.push(face));
    const loads = await Promise.allSettled(faces.map((face) => face.load()));
    await document.fonts.ready;
    return faces.filter((_, i) => loads[i]?.status === "rejected").map((face) => `"${face.family.replace(/^["']|["']$/g, "")}" ${face.unicodeRange}`);
  });
  if (unreadable.length) {
    await page.close();
    throw new Error(FONT_TEXT[lang](unreadable));
  }
  if (!figure) return { page, width, height };
  await page.evaluate(`window.__show = ${figure.show.toString()};`);
  const box = await page.evaluate(() => {
    const drawn = document.body.firstElementChild?.getBoundingClientRect();
    return { width: Math.ceil(drawn?.width ?? 0), height: Math.ceil(drawn?.height ?? 0) };
  });
  await page.setViewportSize(box);
  return { page, ...box, html: figure };
}

/**
 * 止めてある図の時刻を `t` 秒に動かし、描き終わるまで待つ。
 * HTML で描く図は時刻で動かないので、段 `step` を図に書く。`step` が無い時は段を書かず、全ての段を見せた形で描く
 */
export async function seekStage(
  stage: Stage,
  t: number,
  step?: number,
  freshFrame = false,
): Promise<void> {
  await stage.page.evaluate(
    ([t, step, html, fresh]) =>
      new Promise<void>((done) => {
        const host = window as unknown as CaptureWindow;
        const figure = document.body.firstElementChild as HTMLElement | SVGElement;
        if (fresh && figure instanceof SVGElement) {
          // Invalidate the entire SVG paint after seeking. Otherwise Chromium can
          // reuse composited tiles from the preceding frame and leave holes.
          host.__animatedSvg = figure;
        }
        if (!html || figure instanceof SVGElement) {
          figure.style.setProperty("--play", "paused");
          figure.style.setProperty("--at", String(t));
          host.__rewind(figure);
        }
        if (html && step !== undefined)
          (
            window as unknown as {
              __show: (figure: HTMLElement | SVGElement, step: number) => void;
            }
          ).__show(figure, step);
        if (fresh && figure instanceof SVGElement) {
          const frame = figure.cloneNode(true) as SVGElement;
          const original = [figure, ...figure.querySelectorAll<SVGElement>("*")];
          const copy = [frame, ...frame.querySelectorAll<SVGElement>("*")];
          const copies = new Map(original.map((node, i) => [node, copy[i]!]));
          for (const animation of figure.getAnimations({ subtree: true })) {
            if (!(animation.effect instanceof KeyframeEffect)) continue;
            const node = animation.effect.target;
            if (!(node instanceof SVGElement)) continue;
            const part = copies.get(node);
            if (!part) continue;
            part.style.setProperty("animation", "none", "important");
            const computed = getComputedStyle(node);
            const properties = new Set(animation.effect.getKeyframes().flatMap(Object.keys));
            for (const property of properties) {
              if (["offset", "computedOffset", "easing", "composite"].includes(property)) continue;
              const css = property.startsWith("--")
                ? property
                : property.replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());
              const value = computed.getPropertyValue(css);
              if (value) part.style.setProperty(css, value);
            }
          }
          figure.replaceWith(frame);
        }
        requestAnimationFrame(() => requestAnimationFrame(() => done()));
      }),
    [t, step, stage.html !== undefined, freshFrame] as const,
  );
}

/**
 * `t` 秒の止め絵の PNG。図の外 (角の丸みの外) は透明にする。
 * HTML で描く図は段 `step` (0 から数える) を書いた形を撮り、`step` が無い時は全ての段を見せた形を撮る (#3923)
 */
export async function still(stage: Stage, t: number, step?: number): Promise<Buffer> {
  await seekStage(stage, t, step);
  return stage.page.screenshot({ type: "png", omitBackground: true });
}

export interface Film {
  frames: number;
  mp4?: Buffer;
  gif?: Buffer;
}

/** 撮る頁に置いた詰める箱 (`film.ts` の `makeFilm` が作る物) */
type FilmWindow = Window & { __film: FilmBox };

/**
 * 計画 (`planFilm`) のとおりに 1 周を撮り、mp4 と GIF に詰める。GIF の色の表は計画の `samples` 秒の絵から作る。
 * 詰める処理は書き出す入口と同じ物 (`makeFilm`) を、字の並びにして撮る頁へ送って動かす (#3644)
 */
export async function film(
  stage: Stage,
  plan: FilmPlan,
  finish?: number,
  overview?: Buffer,
): Promise<Film> {
  const { page, width, height } = stage;
  const size: FilmSize = { width, height, scale: FILM_SCALE, fps: plan.fps, mp4: plan.mp4, gifFrames: plan.gifFrames };
  await page.evaluate(`(async () => { window.__film = await (${makeFilm.toString()})(window.__tools, ${JSON.stringify(size)}); })()`);

  const ending = overview?.toString("base64");
  const shoot = async (t: number): Promise<string> => {
    if (ending && plan.holdFrom !== undefined && t >= plan.holdFrom) return ending;
    await seekStage(stage, t, stage.html ? stepAt(stage.html.starts, t) : undefined, true);
    try {
      return (await page.screenshot({ type: "png" })).toString("base64");
    } finally {
      await page.evaluate(() => {
        const host = window as unknown as CaptureWindow;
        if (!host.__animatedSvg) return;
        document.body.firstElementChild?.replaceWith(host.__animatedSvg);
        delete host.__animatedSvg;
      });
    }
  };
  /** 撮った PNG を頁の中で絵に戻し、箱に色の表の元 (`sample`) かコマ (`push`) として渡す */
  const feed = (png: string, i: number | undefined): Promise<void> =>
    page.evaluate(
      async ([png, i]) => {
        const box = (window as unknown as FilmWindow).__film;
        const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))], { type: "image/png" }));
        try {
          if (i === undefined) box.sample(bitmap);
          else await box.push(bitmap, i);
        } finally {
          bitmap.close();
        }
      },
      [png, i] as const,
    );
  if (plan.gifFrames.length) {
    for (const t of plan.samples) await feed(await shoot(t), undefined);
    await page.evaluate(() => (window as unknown as FilmWindow).__film.seal());
  }
  for (let i = 0; i < plan.frames; i++) {
    const at =
      plan.holdFrom === undefined && i === plan.frames - 1 && finish !== undefined
        ? finish
        : i / plan.fps;
    await feed(await shoot(at), i);
  }
  const out = await page.evaluate(async () => {
    const base64 = (bytes: Uint8Array): string => {
      let text = "";
      for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      return btoa(text);
    };
    const made = await (window as unknown as FilmWindow).__film.finish();
    return { ...(made.mp4 ? { mp4: base64(made.mp4) } : {}), ...(made.gif ? { gif: base64(made.gif) } : {}) };
  });
  return {
    frames: plan.frames,
    ...(out.mp4 ? { mp4: Buffer.from(out.mp4, "base64") } : {}),
    ...(out.gif ? { gif: Buffer.from(out.gif, "base64") } : {}),
  };
}
