/** 使い方の頁の「運ぶ物」の節の段落 (#3345) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "carry",
  ja: [
    "手描き風の見た目では、何も指定しない矢印は線を引く動きだけになります。以前の見た目では、図の種類ごとに決まったものが動きます。",
    "矢印の行の終わりに`[tag: <値>]`を付けると文字のタグが、`[carry: coin]`を付けるとコインが動きます。番号や証明書のような値を渡す時はタグを、代金やトークンのようにお金が動く時はコインを使います。",
    "最初の行に書いた`[carry: package]`などの設定は、矢印の行で上書きできます。`icon:`と同じアイコンの名前か、出発する箱のアイコンを使う`from`を書けます。循環図の戻る矢印では、その行に直接書いた時だけ動きます。",
    "`[carry: none]`を付けると、何も動きません。知らせるだけで物が動かない矢印に使います。",
  ],
  en: [
    "In the handwritten look, an edge draws its shaft and head when it carries nothing. The classic look keeps each kind’s original carrier.",
    "Adding `[tag: <value>]` at the end of the line sends a tag with text on it, and `[carry: coin]` sends a coin. Use a tag for lines that move a value such as a number or a proof, and a coin for lines that move worth such as money or tokens.",
    "Set a default such as `[carry: package]` on the heading and override it on an edge. Use any `icon:` name or `from` for the source box icon. A cycle return carries only what its edge declares.",
    "`[carry: none]` sends nothing. Use it for lines that only tell, with nothing changing hands.",
  ],
};
