/** 使い方の頁の「段」の節に置く、箱の下の字の書き換えの段落 (#3345) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "steps",
  ja: ["`note <ID>: <文字>`と書くと、そのステップから箱の下の文字が変わります。残高や状態のように、途中で変わる値を見せる時に使います。"],
  en: [
    "`note <id>: <text>` rewrites the caption under a box from that step on. Use it to show a value that changes step by step, such as a balance or a state, right on the box.",
  ],
};
