/**
 * 線の描き方 (#3643) の名前と、手描きの線に描き替える処理の置き場。
 *
 * 描き替える処理 (`pen.ts`) は大きいので、軽い入口が最初に読む量に入れず、置き場だけを最初から持つ。
 * 全部を持つ入口と書き出しは読み込みの時に処理を置き (`pen-all.ts`)、軽い入口は `loadLine` が後から読んで置く (`light.ts`)。
 * 描く処理は描き終えた SVG をここへ渡し、手描きの線を選んだ時だけ描き替えさせる。
 */
import { FIGURE_TEXT } from "../figure-text";
import type { NotationLang } from "../words";
import { currentDesign } from "../look/design";

/** 線の描き方。`ruler` は定規の線、`pen` は手描きのペンの線 */
export type LineStyle = "ruler" | "pen";
export const LINE_STYLES: readonly LineStyle[] = ["ruler", "pen"];

let pen: ((svg: string) => string) | undefined;

/** 手描きの線に描き替える処理を置く */
export function registerPen(draw: (svg: string) => string): void {
  pen = draw;
}

/** 手描きの線に描き替える処理を今すぐ使える形で持っているか */
export const penLoaded = (): boolean => pen !== undefined;

/** 描いた図の SVG を線の描き方 `line` で描き直す。定規の線はそのまま返し、手描きの線の処理を読んでいない時は `lang` の言葉で断る */
export function drawLines(svg: string, line: LineStyle | undefined, lang: NotationLang): string {
  if ((line ?? currentDesign().line) !== "pen") return svg;
  if (pen === undefined) {
    if (line === undefined) return svg;
    throw new Error(FIGURE_TEXT[lang].penNotLoaded);
  }
  const painted = pen(svg);
  if (!/data-(?:travel-(?:on|dock)|pen-trace)=/u.test(painted)) return painted;
  const paths = new Map(
    [...painted.matchAll(/<path\b[^>]*data-travel-path="([^"]+)"[^>]*\bd="([^"]+)"/gu)].map(
      (match) => [match[1], match[2]],
    ),
  );
  const dockPath = (id: string, lead: string, tail: string, ruler: string): string => {
    const path = paths.get(id);
    return path?.startsWith("M") ? `M ${lead} L ${path.slice(1).trimStart()} L ${tail}` : ruler;
  };
  return painted
    .replace(
      /(<path\b[^>]*data-pen-trace="([^"]+)"[^>]*\bd=")([^"]*)(")/gu,
      (_match, before, id, ruler, after) => before + (paths.get(id) ?? ruler) + after,
    )
    .replace(
      /(<g\b[^>]*data-travel-dock="([^"]+)" data-travel-lead="([^"]+)" data-travel-tail="([^"]+)"[^>]*offset-path:path\(')([^']*)('\))/gu,
      (_match, before, id, lead, tail, ruler, after) =>
        before + dockPath(id, lead, tail, ruler) + after,
    )
    .replace(
      /(<path\b[^>]*data-travel-mask="([^"]+)" data-travel-lead="([^"]+)" data-travel-tail="([^"]+)"[^>]*\bd=")([^"]*)(")/gu,
      (_match, before, id, lead, tail, ruler, after) =>
        before + dockPath(id, lead, tail, ruler) + after,
    )
    .replace(
      /(<g\b[^>]*data-travel-on="([^"]+)"[^>]*offset-path:path\(')([^']*)('\))/gu,
      (_match, before, id, ruler, after) => before + (paths.get(id) ?? ruler) + after,
    );
}
