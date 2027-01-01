/** 使い方の頁の「運ぶ物」の節の段落 (#3345) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "carry",
  ja: [
    "手書き風では指定がない線の軸と矢じりを順に描く。従来の見た目では、種類ごとの運ぶ物がそのまま走る。",
    "線の行の終わりに `[tag: <値>]` を足すと字を書いた札を、`[carry: coin]` を足すと硬貨を走らせる。番号や証明のような値が動く線には札を、代金やトークンのように価値が動く線には硬貨を使う。",
    "図の1行目の `[carry: package]` を線の行で上書きできる。`icon:` と同じ絵の名前、出発する箱の絵を使う `from` を書ける。循環図の戻る線は、線に直接書いた物だけを運ぶ。",
    "`[carry: none]` は何も走らせない。知らせるだけで物が動かない線に使う。",
  ],
  en: [
    "In the handwritten look, an edge draws its shaft and head when it carries nothing. The classic look keeps each kind’s original carrier.",
    "Adding `[tag: <value>]` at the end of the line sends a tag with text on it, and `[carry: coin]` sends a coin. Use a tag for lines that move a value such as a number or a proof, and a coin for lines that move worth such as money or tokens.",
    "Set a default such as `[carry: package]` on the heading and override it on an edge. Use any `icon:` name or `from` for the source box icon. A cycle return carries only what its edge declares.",
    "`[carry: none]` sends nothing. Use it for lines that only tell, with nothing changing hands.",
  ],
};
