/**
 * `dragon check` の中身 (#3455)。記法を描かずに読み、誤りと知らせを行と列を付けて返す。
 *
 * AI が書いた記法を確かめて直す輪で使う。誤りは描けない行で、知らせ (似た名前の箱、#3438) は描けるが書き手に見せたい行。
 * Markdown の file は dragon の囲み (```dragon) だけを読み、行は囲みの中の行でなく元の file の行で返す。
 * 図の頭に定義の無い `+名前` は、読む処理と同じく共有のブロック集から引く。
 * 崩れを確かめる時 (`--layout`、#3484) だけ、誤りの無い図を描き、崩れを段を始める `step` の行の知らせとして足す。
 * 描く図の言語は、命令が `--lang` を渡さない時、書き出しと同じく確かめる file から決める (#3943)。図の中で dragon が足す字 (始まりの札など) を、書き出す図と同じ字で測るため。
 * 注釈を除いた最初の行が `blocks` の版の行の記法は、図ではなく足したブロックの定義の file として読む (#3508)。
 * 共有のブロック集へ PR を出す前に、組み立て直していない `dragon` で定義と、定義を渡した見本を確かめるため。
 * HTMLのfile (#3908) は、HTMLの形の図 (`<dg-<種類>>`) と、記法の塊 (`<pre class="dragon">` と `<pre><code class="language-dragon">`) を読む。
 * HTMLの形の図の誤りは、記法の行ではなく、その行を作った要素の行と列と名前 (`<dg-box>`) で返し、崩れは段を始める `<dg-step>` の行で返す。
 */
import { readFigureElement } from "./html-form/convert";
import { type FormError, formMessage, isFigureTag } from "./html-form/figure";
import { attrOf, elementsOf, type HtmlElement, parseHtml, textOf } from "./html-form/html";
import { dedent } from "./embed/dedent";
import { extractDiagrams } from "./markdown";
import { placementCheck } from "./layout/placement-check";
import { designOf, type DesignName } from "./look/design";
import { isGuidePage, type SectionFigure, sceneLinkErrors, sectionsOf } from "./page/scene-links";
import { parseNotation } from "./parser";
import type { LayoutBreak } from "./render/breaks";
import {
  describeBreak,
  diagramBreaks,
  finder,
  overviewBreaks,
  stepLines,
} from "./render/layout-check";
import { drawDiagram, drawOverview, type DrawOptions } from "./render/draw";
import { isBlankOrComment, tokenize } from "./tokenize";
import { type UserBlocks, versionLine } from "./user-blocks";
import { readBlocks } from "./user-blocks-read";
import { authoredPath, isNotationJson, notationJsonInput } from "./notation-json";
import { readForm, resolveFormPath } from "./notation-json-form";
import { readDiagram } from "./version";
import type { Diagram } from "./schema";
import { hasKanaKanji, type NotationLang, textLang } from "./words";

export interface Problem {
  file: string;
  line: number;
  column: number;
  severity: "error" | "warning";
  message: string;
  /** 描いた図の崩れの知らせなら、その崩れ (#3484) */
  layout?: LayoutBreak;
  fix?: string;
  path?: string;
}

export type LayoutCoordinates = {
  file: string;
  line: number;
  coordinates: ReturnType<typeof placementCheck>["coordinates"];
};

/** 崩れの知らせの文に段を添える形。`step` は 1 から数える。命令の言葉で段を書くため、命令が渡す */
export type StepNote = (step: number, text: string) => string;

/** 確かめるfileの読み方。Markdownは囲みだけを、HTMLはHTMLの形の図と記法の塊だけを読む */
export type CheckedForm = "notation" | "markdown" | "html" | "json";

/** 確かめるfileの拡張子と読み方 */
export const CHECKED_FILES: Readonly<Record<string, CheckedForm>> = {
  ".dragon": "notation",
  ".md": "markdown",
  ".markdown": "markdown",
  ".html": "html",
  ".htm": "html",
  ".json": "json",
};

/** `checkText` の設定 */
export interface CheckTextOptions {
  /** 渡すと、誤りの無い図を描いて崩れも確かめ、崩れの知らせの文をこの形で段に添える (#3484) */
  layout?: StepNote;
  layoutCoordinates?: (record: LayoutCoordinates) => void;
  design?: DesignName;
  /** 図の頭に書かずに渡す足したブロックの定義 (`--blocks`、#3508) */
  blocks?: UserBlocks;
  /**
   * 崩れを確かめる時に描く図の言語 (#3943)。渡さない時は知らせの文と同じ `lang` で描く。
   * `"file"` は書き出しと同じく確かめる file から決める。記法の file は図の題と `say` の行 (`textLang`)、Markdown の file は本文に仮名か漢字があるか (`dragon export` の頁)、
   * HTML の file は `<html lang>` が `ja` で始まるか (頁の中の再生の部品)
   */
  figureLang?: "file";
}

const checksOverview = (options: CheckTextOptions): boolean =>
  options.design === undefined || Boolean(designOf(options.design).surface);

function drawForCheck(diagram: Diagram, lang: NotationLang, options: CheckTextOptions) {
  const drawing: DrawOptions = {
    lang,
    blocks: options.blocks,
    design: options.design,
    findBreaks: finder,
  };
  return checksOverview(options) ? drawOverview(diagram, drawing) : drawDiagram(diagram, drawing);
}

/** 注釈と空の行を除いた最初の行が `blocks` の版の行なら、足したブロックの定義の file (#3508)。図は最初の行に図の種類を書く */
export function isBlocksFile(text: string): boolean {
  const first = tokenize(text).find((source) => !isBlankOrComment(source));
  return first !== undefined && versionLine(first) !== undefined;
}

/** 足したブロックの定義の file を読む。誤りは `file` を頭に付けた出す行の形で返す (#3508) */
export function readBlocksFile(file: string, text: string, lang: NotationLang): { ok: true; blocks: UserBlocks } | { ok: false; problems: Problem[] } {
  const read = readBlocks(text, { lang });
  if (read.ok) return { ok: true, blocks: read.blocks };
  return { ok: false, problems: read.errors.map(({ line, column, message }) => ({ file, line, column, severity: "error", message })) };
}

/**
 * `text` を確かめる。`file` は出す行の頭に付ける名前。
 * 足したブロックの定義の file は定義を読む処理 (`readBlocks`) で確かめ、その誤りを返す。
 * 描けない図は描く処理の断りを誤りで返す
 */
export function checkText(
  file: string,
  text: string,
  form: CheckedForm,
  lang: NotationLang,
  options: CheckTextOptions = {},
): Problem[] {
  if (form === "json") {
    let input: unknown;
    try {
      input = JSON.parse(text);
    } catch (error) {
      const message = String(error);
      const located = /line (\d+) column (\d+)/u.exec(message);
      const offset = /position (\d+)/u.exec(message);
      const lines = text.slice(0, offset ? Number(offset[1]) : text.length).split("\n");
      return [
        {
          file,
          line: located ? Number(located[1]) : lines.length,
          column: located ? Number(located[2]) : (lines.at(-1)?.length ?? 0) + 1,
          severity: "error",
          message: lang === "ja" ? "JSONの書式が崩れている" : "Invalid JSON syntax",
          fix:
            lang === "ja"
              ? "示した行と桁の括弧や区切りを確かめる"
              : "Check the brackets or separators at this line and column",
        },
      ];
    }
    const read = readDiagram(input, { lang });
    if (!read.ok)
      return read.errors.map(({ pointer, message, fix }) => ({
        file,
        line: 1,
        column: 1,
        severity: "error",
        path: authoredPath(pointer) || "$",
        message,
        fix: fix ?? (lang === "ja" ? "この項目の書き方を確かめる" : "Check the value at this path"),
      }));
    const { layout, blocks } = options;
    if (!layout) return [];
    const drawnLang = options.figureLang === "file" ? textLang(read.diagram) : lang;
    const form = isNotationJson(input) ? readForm(input, lang) : undefined;
    const authored = form ? notationJsonInput(form.data, lang) : undefined;
    const pathOf = (step: number, event?: number) => {
      if (step < 1) return "$";
      const prefix = `/steps/${step - 1}`;
      const source = event === undefined ? prefix : `${prefix}/events/${event}`;
      if (!form || !authored) return authoredPath(source);
      if (event === undefined && isNotationJson(input) && input.steps === undefined) return "$";
      return authoredPath(resolveFormPath(authored.path(source), form.paths)) || "$";
    };
    const warning = (step: number, message: string, event?: number): Problem => ({
      file,
      line: 1,
      column: 1,
      severity: "warning",
      path: pathOf(step, event),
      message: layout(step, message),
    });
    try {
      const placementWarnings: Problem[] = [];
      let breaks: LayoutBreak[];
      if (options.layoutCoordinates) {
        const overview = drawForCheck(read.diagram, drawnLang, options);
        const inspected = placementCheck(read.diagram, drawnLang, blocks, overview.layout);
        options.layoutCoordinates({ file, line: 1, coordinates: inspected.coordinates });
        if (inspected.authored)
          placementWarnings.push(...inspected.issues.map(({ step, message, fix, target }) => {
            const event =
              target &&
              read.diagram.steps[step - 1]?.events.findIndex(
                (line) =>
                  line.type === "edge" && line.from === target.from && line.to === target.to,
              );
            return {
              ...warning(step, message, event !== undefined && event >= 0 ? event : undefined),
              ...(fix ? { fix } : {}),
            };
          }));
        breaks = overviewBreaks(overview, checksOverview(options), inspected.authored);
      } else
        breaks = diagramBreaks(
          read.diagram,
          drawnLang,
          blocks,
          undefined,
          checksOverview(options),
          options,
        );
      return [...placementWarnings, ...breaks.map((b) => ({
        ...warning(b.step, describeBreak(b, lang), b.event),
        layout: b,
      }))];
    } catch (error) {
      return [
        {
          file,
          line: 1,
          column: 1,
          severity: "error",
          path: "$",
          message: error instanceof Error ? error.message : String(error),
          fix:
            lang === "ja"
              ? "図の宣言と線の行き先を確かめる"
              : "Check the diagram declarations and line targets",
        },
      ];
    }
  }
  if (form === "notation" && isBlocksFile(text)) {
    const read = readBlocksFile(file, text, lang);
    return read.ok ? [] : read.problems;
  }
  if (form === "html") return checkHtml(file, text, lang, options);
  const pieces = form === "markdown" ? extractDiagrams(text) : [{ source: text, line: 1 }];
  const page: NotationLang = hasKanaKanji(text) ? "ja" : "en";
  const problems = notationProblems(file, pieces, lang, options, form === "markdown" ? () => page : textLang);
  return form === "markdown" && isGuidePage(text) ? [...problems, ...guideSceneProblems(file, text, pieces, lang, page)] : problems;
}

/**
 * 説明の頁の md の判定の表の例の行が名指す場面を、同じ問いの節の場面の図から探し、無いか 2 つ以上の場面の図に在る行を誤りで返す (#3892)。
 * 頁の書き出しと同じ断りを出す。読めない図は記法の誤りで知らせるので、ここでは数えない
 */
function guideSceneProblems(file: string, text: string, pieces: readonly { source: string; line: number }[], lang: NotationLang, page: NotationLang): Problem[] {
  const note = /^---\r?\n(?:.*\r?\n)*?note:\s*pop\s*\r?\n/u.test(text) ? { note: "pop" as const } : {};
  const sectionOf = sectionsOf(text);
  const bySection = new Map<number, SectionFigure[]>();
  for (const { source, line } of pieces) {
    const section = sectionOf(line);
    if (section === undefined) continue;
    const parsed = parseNotation(source, { lang: page, ...note });
    if (!parsed.ok) continue;
    bySection.set(section, [...(bySection.get(section) ?? []), { file, first: line, notation: source, diagram: parsed.diagram }]);
  }
  return [...bySection.values()].flatMap((figures) => sceneLinkErrors(figures, lang).map((error) => ({ ...error, severity: "error" as const })));
}

/** 図を受けて、図を描く言語を返す形。file から決めない時は知らせの文の言語を返す */
type DrawnLang = (diagram: Diagram) => NotationLang;

/** `fromFile` は file から決める時の言語の決め方。`figureLang` を渡さない時は知らせの文と同じ `lang` で描く */
const drawnLangOf = (options: CheckTextOptions, lang: NotationLang, fromFile: DrawnLang): DrawnLang => (options.figureLang === "file" ? fromFile : () => lang);

/** 記法の塊ごとの誤りと知らせ。`line` は塊の1行目のfileの行。`fromFile` は file から決める時の図の言語の決め方 */
function notationProblems(file: string, pieces: readonly { source: string; line: number }[], lang: NotationLang, options: CheckTextOptions, fromFile: DrawnLang): Problem[] {
  const { layout, blocks } = options;
  const drawn = drawnLangOf(options, lang, fromFile);
  return pieces.flatMap(({ source, line }) => {
    const parsed = parseNotation(source, { lang, ...(blocks !== undefined ? { blocks } : {}) });
    const found = parsed.ok ? (parsed.notices ?? []).map((n) => ({ ...n, severity: "warning" as const })) : parsed.errors.map((e) => ({ ...e, severity: "error" as const }));
    const problems: Problem[] = found.map(({ line: at, column, message, severity }) => ({ file, line: line + at - 1, column, severity, message }));
    if (layout === undefined || !parsed.ok) return problems;
    const steps = stepLines(source);
    let breaks: LayoutBreak[];
    try {
      if (options.layoutCoordinates) {
        const lang = drawn(parsed.diagram);
        const overview = drawForCheck(parsed.diagram, lang, options);
        const inspected = placementCheck(parsed.diagram, lang, blocks, overview.layout);
        options.layoutCoordinates?.({ file, line, coordinates: inspected.coordinates });
        if (inspected.authored)
          problems.push(...inspected.issues.map((issue): Problem => ({
              file,
              line: line + placementIssueLine(source, steps, issue.step, issue.target) - 1,
              column: 1,
              severity: "warning",
              message: layout(issue.step, issue.message),
              ...(issue.fix ? { fix: issue.fix } : {}),
            })));
        breaks = overviewBreaks(overview, checksOverview(options), inspected.authored);
      } else
        breaks = diagramBreaks(
          parsed.diagram,
          drawn(parsed.diagram),
          blocks,
          undefined,
          checksOverview(options),
          options,
        );
    } catch (error) {
      return [
        ...problems,
        {
          file,
          line,
          column: 1,
          severity: "error",
          message: error instanceof Error ? error.message : String(error),
        },
      ];
    }
    return [
      ...problems,
      ...breaks.map((b): Problem => ({
        file,
        line:
          line +
          placementIssueLine(
            source,
            steps,
            b.step,
            (() => {
              const event =
                b.event === undefined
                  ? undefined
                  : parsed.diagram.steps[b.step - 1]?.events[b.event];
              return event?.type === "edge" ? event : undefined;
            })(),
          ) -
          1,
        column: 1,
        severity: "warning",
        message: layout(b.step, describeBreak(b, lang)),
        layout: b,
      })),
    ];
  });
}

function placementIssueLine(
  source: string,
  steps: number[],
  step: number,
  target?: { from: string; to: string },
): number {
  const start = steps[step - 1] ?? 1;
  const end = steps[step] ?? Number.POSITIVE_INFINITY;
  if (!target) return start;
  return (
    tokenize(source).find((row) => {
      if (row.line < start || row.line >= end) return false;
      const match = /^([^\s]+)\s*->\s*([^\s:[]+)/u.exec(row.text);
      return match?.[1] === target.from && match[2] === target.to;
    })?.line ?? start
  );
}

/** HTMLの形の誤りを出す行の形にする。要素の名前で始まらない文は、頭に要素の名前を付ける */
const formProblem = (file: string, error: FormError, severity: Problem["severity"]): Problem => ({ file, line: error.line, column: error.column, severity, message: formMessage(error) });

/** HTMLの頁の図。HTMLの形の図の要素と、記法の塊の字と1行目の行を、頁の並びで */
function pageFigures(node: HtmlElement): ({ form: HtmlElement } | { source: string; line: number })[] {
  if (isFigureTag(node.name)) return [{ form: node }];
  const classes = (element: HtmlElement): string[] => (attrOf(element, "class") ?? "").split(/\s+/u);
  const block = node.name === "pre" && classes(node).includes("dragon") ? node : node.name === "pre" ? elementsOf(node).find((child) => child.name === "code" && classes(child).includes("language-dragon")) : undefined;
  if (block) {
    const first = block.children[0];
    return [{ source: dedent(textOf(block)), line: first?.line ?? block.line }];
  }
  return elementsOf(node).flatMap(pageFigures);
}

/** HTMLのfileを確かめる (#3908)。HTMLの形の図は要素の行と名前で、記法の塊は塊の中の記法の行をfileの行に直して返す */
function checkHtml(file: string, text: string, lang: NotationLang, options: CheckTextOptions): Problem[] {
  const { layout, blocks } = options;
  const root = parseHtml(text);
  // 頁の中の再生の部品と同じく、`<html lang>` が `ja` で始まる頁の図を日本語で描く (#3943)
  const html = elementsOf(root).find((element) => element.name === "html");
  const page: NotationLang = (attrOf(html ?? root, "lang") ?? "").toLowerCase().startsWith("ja") ? "ja" : "en";
  const drawn = drawnLangOf(options, lang, () => page);
  return pageFigures(root).flatMap((figure): Problem[] => {
    if (!("form" in figure)) return notationProblems(file, [figure], lang, options, () => page);
    const read = readFigureElement(figure.form, { lang, ...(blocks !== undefined ? { blocks } : {}) });
    if (!read.ok) return read.errors.map((error) => formProblem(file, error, "error"));
    const problems = read.notices.map((notice) => formProblem(file, notice, "warning"));
    if (layout === undefined) return problems;
    let breaks: LayoutBreak[];
    try {
      if (options.layoutCoordinates) {
        const lang = drawn(read.diagram);
        const overview = drawForCheck(read.diagram, lang, options);
        const inspected = placementCheck(read.diagram, lang, blocks, overview.layout);
        options.layoutCoordinates?.({
          file,
          line: read.root.line,
          coordinates: inspected.coordinates,
        });
        if (inspected.authored)
          problems.push(...inspected.issues.map((issue): Problem => {
              const step = read.steps[issue.step - 1] ?? read.root;
              return {
                ...formProblem(
                  file,
                  {
                    line: step.line,
                    column: step.column,
                    element: step.name,
                    message: layout(issue.step, issue.message),
                  },
                  "warning",
                ),
                ...(issue.fix ? { fix: issue.fix } : {}),
              };
            }));
        breaks = overviewBreaks(overview, checksOverview(options), inspected.authored);
      } else
        breaks = diagramBreaks(
          read.diagram,
          drawn(read.diagram),
          blocks,
          undefined,
          checksOverview(options),
          options,
        );
    } catch (error) {
      return [...problems, formProblem(file, { line: read.root.line, column: read.root.column, element: read.root.name, message: error instanceof Error ? error.message : String(error) }, "error")];
    }
    return [
      ...problems,
      ...breaks.map((b): Problem => {
        const step = read.steps[b.step - 1] ?? read.root;
        return { ...formProblem(file, { line: step.line, column: step.column, element: step.name, message: layout(b.step, describeBreak(b, lang)) }, "warning"), layout: b };
      }),
    ];
  });
}

/** 1 件 1 行の形。`<file>:<行>:<列> <重さ> <文>` */
export const problemLine = (p: Problem): string =>
  `${p.file}:${p.path ?? `${p.line}:${p.column}`} ${p.severity} ${p.message}${(p.path || p.file.endsWith(".json")) && p.fix ? ` (${p.fix})` : ""}`;
