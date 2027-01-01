/** 使い方の頁の「段」の節に置く、出典の段落 (#3345) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "steps",
  ja: ["`source <名前> [url: <URL>]`は、そのステップの出典です。1つのステップに何行でも書けます。図の上には表示せず、画面を読み上げるソフト向けのステップの一覧に、リンクとして入ります。URLの書き方は、箱のリンクと同じです。"],
  en: [
    "A `source <name> [url: <URL>]` line is a source for that step. A step can have any number of them. They stay out of the diagram and the shown text, and appear as links named by the source in the step list that screen readers read. The URL takes the same forms as a box link.",
  ],
};
