/** 使い方の頁の「線」の節に置く、線の名前の置き場所の段落 (#3345) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "edges",
  ja: ["矢印の名前の位置は自動で決まります。変えたい時だけ、行の終わりに`[side: above]`、`below`、`left`、`right`のどれかを付けます。"],
  en: ["The label is placed automatically. Only when the placement breaks, add `[side: above]`, `below`, `left` or `right` at the end of the line to say which side it goes."],
};
