import type { MenuPlace } from "../blocks/pop/block";
import { asyncDash } from "../blocks/edge/draw";
import { designOf, type DesignName } from "../look/design";
/**
 * 同じ原本の JSON から、mp4、GIF、HTML、PNG、SVG を書き出す。形を選ばない時は SVG を除く 4 つを書く (#3891)。
 *
 * 見せ方は頁と同じく枠の幅で選ぶ (`chooseView`)。幅は寄って見せる窓の幅にもなる。
 * 配管の図は再生の部品と同じく寄って追わず、幅を渡しても止めた形で書き出す (#3852)。
 * 寄って見せる図で幅の指定が無い時は、記事の本文ほどの枠 (`FOLLOW_WIDTH`) で寄る。
 * 頁に要る物 (描いた図と色の値と描かれうる字) は、ブラウザの書き出す入口と同じ処理 (`page.ts`) で集める (#3667)。
 * PNG は最後の段の止め絵を、全体を止めた見せ方で撮る。
 * HTML で描く図 (判定の表) は、頁の表でなく書き出す絵の形 (例を帯に置いた SVG、#3891) を撮る。
 * 撮る頁で描いた大きさを測って撮り、動画は段ごとに種類の部品の `html.show` で段を図に書く (#3923)。
 * その PNG は、段を選ばない時は段を書かずに全ての段を見せ、`step` を選んだ時はその段を書いた形を撮る。
 * SVG は最後の段の止め絵 (`figure: true`) を、判定の表は書き出す絵の形を書き、描いた字の書体を `data:` で埋める (#3891)。
 * 字は図で描く字だけに削り、撮る頁と HTML の両方に同じ物を埋める。
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { paletteVars, type Theme } from "../look/values";
import { READER_LOOK } from "../look/typography";
import type { Overlap } from "../render/ink";
import type { LineStyle } from "../render/pen-store";
import { drawDiagram, drawExportPlayback, imageNumberingOf, paletteOf } from "../render/svg";
import type { ViewMode } from "../schema";
import type { UserBlocks } from "../user-blocks";
import { chooseView } from "../view";
import type { NotationLang } from "../words";
import { KIND_FOLDERS } from "../kinds/index";
import { partsOf } from "../kinds/registry";
import { film, type HtmlFigure, launch, sizeOf, stage, still } from "./capture";
import { planFilm } from "./film";
import { charsOf, fontFaces } from "./fonts";
import { pageHtml } from "./html";
import { pageInfoLogos, prepareInfoLogos } from "./info-logos";
import { planPage, svgTexts } from "./page";
import { DETAIL_MENU } from "../look/detail-menu";

/** 書き出した頁と見本帳に収める配管の図の並べ方を組む部品 (#3748)。見本帳の build が読む */
export { pipeLayouts, type PipeLayoutsOptions } from "./layouts";

export type ExportFormat = "mp4" | "gif" | "html" | "png" | "svg";

export interface ExportOptions {
  design?: DesignName;
  titleOutside?: boolean;
  description?: boolean;
  /** 書き出す先の dir。無ければ作り、書き出しに失敗した時は作った dir を残さない (#3013) */
  outDir: string;
  /** file の名前 (拡張子を除く)。既定は `diagram` */
  name?: string;
  /** 書き出す形。既定は SVG を除く 4 つ (`DEFAULT_FORMATS`) */
  formats?: ExportFormat[];
  /** 枠の幅 (CSS の px)。見せ方を選び、寄って見せる窓の幅になる */
  width?: number;
  palette?: string;
  theme?: Theme;
  /** HTML の再生の帯を 4 つの釦にする */
  controls?: "none" | "one" | "single" | "full";
  menu?: MenuPlace;
  /** 線の描き方 (#3643)。`pen` は手描きのペンの線で描き、HTML の頁も同じ描き方で描き直す。書かなければ定規の線 */
  line?: LineStyle;
  /** mp4 の 1 秒のコマの数 */
  fps?: number;
  /** GIF の 1 秒のコマの数 */
  gifFps?: number;
  /**
   * 図の中の字 (図に足す字、全体図の札、HTML の読み上げの名前) と断りの文 (描けない時、書き出す道具が無い時) の言葉 (#3001、#3338)。
   * 書かなければ、図の中の字は図の題か段の本文 (`say`) に仮名か漢字があれば日本語、無ければ英語にし、断りの文は英語にする (#3516)
   */
  lang?: NotationLang;
  /** PNG に撮る段 (1 から数える)。書かなければ最後の段 (#3484)。崩れを知らされた段を撮って見るために使う */
  step?: number;
  /**
   * 原本の頭に書かずに渡す、使う人が足すブロックの定義 (`dragon export --blocks`、#3606)。`readBlocks` が読んだ物。
   * 頁に埋める原本の定義の欄 (`define`) にも入れ、頁が原本を読み直して同じ図を描けるようにする。原本の頭の定義と同じ名前の定義は原本の物を使う
   */
  blocks?: UserBlocks;
}

/** 図に無い段を `step` に選んだ時の断り (#3484)。撮る前に断り、命令は使い方の誤りとして終える */
export class NoSuchStep extends Error {
  constructor(
    readonly step: number,
    readonly count: number,
  ) {
    super(`No step ${step} in the diagram (steps 1 to ${count})`);
  }
}

export interface ExportResult {
  /** 書き出した file の path */
  files: Partial<Record<ExportFormat, string>>;
  view: ViewMode;
  /** 撮ったコマの数 */
  frames: number;
  /** 動画のコマの大きさ (CSS の px)。撮る画素はこの 2 倍 */
  width: number;
  height: number;
  /** 段ごとの止め絵で同時に見えている字の重なり (#3178)。命令はこれを標準エラーに出す */
  overlaps: Overlap[];
}

/** 書き出せる形。命令が `--format` の値を確かめる時にも使う */
export const FORMATS: readonly ExportFormat[] = ["mp4", "gif", "html", "png", "svg"];

/** 形を選ばない時に書く形。SVG は選んだ時だけ書く (#3891) */
export const DEFAULT_FORMATS: readonly ExportFormat[] = ["mp4", "gif", "html", "png"];

/** 頁に図を置いて動かす script。build で `player-global.ts` を 1 file に束ねた物で、この入口と同じ dir に置く */
const PLAYER = new URL("./player.global.js", import.meta.url);

export function fitImageWidth(svg: string, width: number): string {
  const size = sizeOf(svg);
  if (!size.width) return svg;
  const scale = Math.min(1, width / size.width);
  const root = /^<svg\b[^>]*>/u.exec(svg)?.[0] ?? "";
  const internal = /\bdata-paper-unit="([^"]+)"/u.exec(root)?.[1];
  const viewWidth = /\bviewBox="\S+\s+\S+\s+(\S+)/u.exec(root)?.[1];
  const wireScale =
    scale * (internal ? Number(internal) : size.width / Number(viewWidth ?? size.width));
  const height = Number((size.height * scale).toFixed(8));
  const fitted =
    scale < 1
      ? svg.replace(/^<svg\b[^>]*>/u, (open) =>
          open.replace(
            / width="\d+(?:\.\d+)?" height="\d+(?:\.\d+)?"/u,
            ` width="${width}" height="${height}"`,
          ),
        )
      : svg;
  return fitted.replace(/<path\b[^>]*\bdata-async-wire=""[^>]*>/gu, (path) => {
    const data = /\sd="([^"]+)"/u.exec(path)?.[1];
    if (!data) return path;
    const dash = asyncDash(data, wireScale) || "none";
    if (path.includes("stroke-dasharray:"))
      return path.replace(/stroke-dasharray:[^;"]*/u, `stroke-dasharray:${dash}`);
    return path.replace(/stroke-dasharray="[^"]*"/u, `stroke-dasharray="${dash}"`);
  });
}

export async function exportDiagram(input: unknown, options: ExportOptions): Promise<ExportResult> {
  const formats = options.formats ?? DEFAULT_FORMATS;
  prepareInfoLogos(input);
  const plan = planPage(
    input,
    options,
    (options.step === undefined && (formats.includes("png") || formats.includes("svg"))) ||
      formats.includes("mp4") ||
      formats.includes("gif"),
  );
  const { rendered, said, vars, width, followSvg, picture } = plan;
  const movieVars = plan.overview
    ? paletteVars(
        paletteOf(
          {
            design: plan.design,
            palette: plan.overview.palette,
          },
          plan.overview.theme,
        ),
        plan.overview.theme,
      )
    : vars;
  const { timeline } = rendered;
  const replay =
    formats.includes("mp4") || formats.includes("gif")
      ? drawExportPlayback(input, {
          ...options,
          design: plan.design,
          palette: plan.overview?.palette ?? rendered.palette,
          theme: rendered.theme,
          line: plan.line,
          lang: plan.lang,
        })?.playback
      : undefined;
  const steps = timeline.stills.length;
  if (options.step !== undefined && !(Number.isInteger(options.step) && options.step >= 1 && options.step <= steps)) throw new NoSuchStep(options.step, steps);
  const view = chooseView(rendered, width).mode;
  // 判定の表は書き出す絵の形を撮る。寄って見せる図の動画は枠の幅で描いた全体図を撮る
  const replayWidth = options.width ?? READER_LOOK.width;
  const replaySvg = replay && fitImageWidth(replay.svg, replayWidth);
  const videoSvg =
    replaySvg ?? picture ?? (view === "follow" && followSvg ? followSvg : rendered.svg);
  const numbered =
    options.step === undefined && imageNumberingOf(rendered.diagram.kind, plan.design);
  const readerTitle =
    options.step === undefined &&
    Boolean(designOf(plan.design).surface) &&
    KIND_FOLDERS[rendered.diagram.kind].legacyStillExport;
  const printed =
    !plan.overview &&
    (formats.includes("svg") || ((numbered || readerTitle) && formats.includes("png"))) &&
    !picture
      ? drawDiagram(input, {
          figure: true,
          readerTitle,
          design: plan.design,
          palette: rendered.palette,
          theme: rendered.theme,
          lang: plan.lang,
          line: plan.line,
          ...(plan.titleOutside === undefined ? {} : { titleOutside: plan.titleOutside }),
          ...(plan.description === undefined ? {} : { description: plan.description }),
          ...(options.blocks ? { blocks: options.blocks } : {}),
        })
      : undefined;
  const overviewSvg =
    options.step === undefined && plan.overview
      ? fitImageWidth(
          plan.overview.svg,
          options.width ?? DETAIL_MENU.figure - 2 * DETAIL_MENU.frameBorder,
        )
      : undefined;
  const stillSvg =
    overviewSvg ?? picture ?? (numbered || readerTitle ? printed?.svg : undefined) ?? rendered.svg;
  const fontCss = await fontFaces(
    charsOf(replay ? [...plan.texts, ...svgTexts(replay.svg)] : plan.texts),
    Boolean(designOf(plan.design).fonts),
  );
  const show = partsOf(rendered.layout.kind)?.html?.show;
  const figure: HtmlFigure | undefined = show ? { show, starts: timeline.steps.map((span) => span.start) } : undefined;

  // 撮る物を全て撮り終えてから書く。撮る所で失敗した時に、書き出し先の dir と途中の file を残さないため (#3013)
  const outputs: [ExportFormat, string | Buffer][] = [];

  if (formats.includes("html"))
    outputs.push([
      "html",
      pageHtml(plan, fontCss, readFileSync(PLAYER, "utf8"), pageInfoLogos(plan.source.info ?? [])),
    ]);
  if (formats.includes("svg")) {
    // 判定の表は書き出す絵の形、ほかの図は最後の段の止め絵。どちらも描いた字だけの書体を頭に埋める
    const svg = overviewSvg ?? picture ?? printed!.svg;
    const faces = await fontFaces(charsOf(svgTexts(svg)), Boolean(designOf(plan.design).fonts));
    outputs.push([
      "svg",
      svg.replace(/^<svg\b[^>]*>/u, (open) => `${open}<style>${faces}</style>`),
    ]);
  }

  let frames = 0;
  // 動画のコマの大きさ。HTML で描く図は撮る頁で測った大きさ、ほかは図の SVG の大きさ
  let size = sizeOf(overviewSvg ?? videoSvg);
  const mp4 = formats.includes("mp4");
  const gif = formats.includes("gif");
  if (mp4 || gif || formats.includes("png")) {
    const browser = await launch(said);
    try {
      if (formats.includes("png")) {
        const pngFont =
          (numbered || readerTitle) && printed
            ? await fontFaces(charsOf(svgTexts(stillSvg)), Boolean(designOf(plan.design).fonts))
            : fontCss;
        const fixed = await stage(browser, stillSvg, pngFont, "", said, figure);
        if (overviewSvg || figure || numbered || readerTitle)
          size = { width: fixed.width, height: fixed.height };
        const step = (options.step ?? steps) - 1;
        const at =
          (overviewSvg ? plan.overview?.timeline.total : undefined) ??
          (numbered && printed ? printed.timeline.total : (timeline.stills[step] ?? 0));
        outputs.push([
          "png",
          await still(fixed, at, options.step === undefined ? undefined : step),
        ]);
      }
      if (mp4 || gif) {
        // コマの数と間引きは書き出す入口と同じ計画で決める (#3644)。GIF の色の表は、最初の絵と段ごとの止め絵から作る
        const filming = replay?.timeline ?? timeline;
        const ending = plan.overview;
        const filmPlan = planFilm(filming, {
          mp4,
          gif,
          fps: options.fps,
          gifFps: options.gifFps,
          holdOverview: Boolean(ending),
        });
        const filmed = await stage(
          browser,
          videoSvg,
          fontCss,
          `${movieVars};background:var(--bg)`,
          said,
          replay && show ? { show, starts: filming.steps.map((span) => span.start) } : figure,
        );
        let finalFrame: Buffer | undefined;
        if (ending) {
          const endingSize = sizeOf(ending.svg);
          const endingWidth = Math.min(
            filmed.width,
            (endingSize.width * filmed.height) / endingSize.height,
          );
          const frame = await stage(
            browser,
            fitImageWidth(ending.svg, endingWidth),
            fontCss,
            `${movieVars};background:var(--bg)`,
            said,
            undefined,
            { width: filmed.width, height: filmed.height },
          );
          try {
            finalFrame = await still(frame, ending.timeline.total);
          } finally {
            await frame.page.close();
          }
        }
        const shot = await film(filmed, filmPlan, replay?.timeline.stills.at(-1), finalFrame);
        frames = shot.frames;
        size = { width: filmed.width, height: filmed.height };
        if (shot.mp4) outputs.push(["mp4", shot.mp4]);
        if (shot.gif) outputs.push(["gif", shot.gif]);
      }
    } finally {
      await browser.close();
    }
  }
  const files = writeOutputs(options.outDir, options.name ?? "diagram", outputs);
  return { files, view, frames, ...size, overlaps: rendered.overlaps };
}

/**
 * 書き出し先の dir を作り、撮った物を並びの順に書く。
 * 書いている途中で失敗した時は、この回に作った dir を中身ごと消してから投げ直す (#3013)。
 * 前から在った dir は消さない。
 */
function writeOutputs(outDir: string, name: string, outputs: [ExportFormat, string | Buffer][]): Partial<Record<ExportFormat, string>> {
  // 作った dir の内で一番上の path。前から在った時は undefined
  const created = mkdirSync(outDir, { recursive: true });
  const files: Partial<Record<ExportFormat, string>> = {};
  try {
    for (const [format, data] of outputs) {
      const path = join(outDir, `${name}.${format}`);
      writeFileSync(path, data);
      files[format] = path;
    }
  } catch (error) {
    if (created !== undefined) rmSync(created, { recursive: true, force: true });
    throw error;
  }
  return files;
}
