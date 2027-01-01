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
  editor: string;
  samples: (kind: string) => string;
  embedding: string;
  details: string;
  previous: string;
  next: string;
}

export const DOCS_WORDS: Record<Lang, DocsWords> = {
  ja: {
    chapters: { start: "はじめに", write: "記法", tools: "ツールで使う" },
    sections: {
      start: "5分で始める",
      short: "短い書き方",
      rules: "4つのルール",
      boxes: "箱",
      edges: "矢印と線",
      regions: "グループ",
      layout: "配置",
      about: "押すと開く説明",
      steps: "ステップ",
      strip: "値の変化",
      carry: "線の上を動くもの",
      json: "JSON",
      html: "HTML",
      place: "ページに置く",
      embed: "ほかのツールに組み込む",
      export: "ファイルに書き出す",
      line: "線の描き方",
      extend: "ブロックを追加する",
      migrate: "古い記法から書き直す",
    },
    contents: "目次",
    lines: ["書き方", "意味"],
    more: "ほかの書き方",
    shapes: "形を選ぶ",
    editor: "エディタで開く",
    samples: (kind) => `${kind}の見本をもっと見る →`,
    embedding: "組み込んだページの見本を見る →",
    details: "詳しい仕様を読む",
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
    editor: "Open in the editor",
    samples: (kind) => `More samples: ${kind} →`,
    embedding: "See the embedded samples →",
    details: "Read the finer rules",
    previous: "Previous",
    next: "Next",
  },
};
