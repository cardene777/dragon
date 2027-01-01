/** 使い方の頁の見出しと画面の字。日本語と英語を必ず両方持つ。図の種類の節の見出しは `text.ts` の `shelf.kinds` を使う */
import type { Lang } from "../text";
import type { Chapter, START_SECTIONS, TOOL_SECTIONS, WRITE_SECTIONS } from "./guide";

export type NamedSection = (typeof START_SECTIONS)[number] | (typeof WRITE_SECTIONS)[number] | (typeof TOOL_SECTIONS)[number];
type NamedChapter = Exclude<Chapter["id"], keyof typeof import("../kind-groups").KIND_GROUPS>;

interface DocsWords {
  chapters: Record<NamedChapter, string>;
  sections: Record<NamedSection, string>;
  /** 狭い画面で節を選ぶ欄の名前 */
  contents: string;
  lines: readonly [string, string];
  more: string;
  shapes: string;
  source: string;
  editor: string;
  samples: (kind: string) => string;
  embedding: string;
  details: string;
  previous: string;
  next: string;
}

export const DOCS_WORDS: Record<Lang, DocsWords> = {
  ja: {
    chapters: { start: "はじめに", write: "書き方", tools: "道具から使う" },
    sections: {
      start: "5分で書く",
      short: "短い書き方",
      rules: "4つの決まり",
      boxes: "箱",
      edges: "矢印と線",
      regions: "区画",
      layout: "配置",
      about: "押すと出る説明",
      steps: "段",
      strip: "変わる値",
      carry: "運ぶ物",
      json: "JSON",
      html: "HTML",
      place: "ページに置く",
      embed: "ほかの道具に組み込む",
      export: "書き出す",
      line: "線の描き方",
      extend: "ブロックを足す",
      migrate: "前の形から書き直す",
    },
    contents: "目次",
    lines: ["書く字", "図に出る物"],
    more: "ほかに書ける事",
    shapes: "形を選ぶ",
    source: "この図の全文",
    editor: "編集画面で開く",
    samples: (kind) => `${kind}の見本をもっと見る →`,
    embedding: "組み込んだページの見本を見る →",
    details: "細かい決まりを読む",
    previous: "前へ",
    next: "次へ",
  },
  en: {
    chapters: { start: "Start here", write: "Writing", tools: "Using it elsewhere" },
    sections: {
      start: "Your first diagram",
      short: "The short form",
      rules: "The four rules",
      boxes: "Boxes",
      edges: "Arrows",
      regions: "Regions",
      layout: "Layout",
      about: "Details on press",
      steps: "Steps",
      strip: "Values that change",
      carry: "What travels",
      json: "JSON",
      html: "HTML",
      place: "Placing on a page",
      embed: "Embedding in other tools",
      export: "Exporting",
      line: "How lines are drawn",
      extend: "Adding blocks",
      migrate: "Rewriting the old form",
    },
    contents: "Contents",
    lines: ["You write", "You get"],
    more: "Other things you can write",
    shapes: "Pick a shape",
    source: "The whole notation",
    editor: "Open in the editor",
    samples: (kind) => `More samples: ${kind} →`,
    embedding: "See the embedded samples →",
    details: "Read the finer rules",
    previous: "Previous",
    next: "Next",
  },
};
