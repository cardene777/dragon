/** 使い方の頁の「箱」の節の、箱の宣言と見た目の属性の段落 (#3345) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "boxes",
  ja: [
    "箱は`box <ID> as <名前> [note: <説明>]`で宣言します。IDは矢印や処理で箱を指す時に使い、図には名前と説明が表示されます。`as <名前>`を省くと、IDがそのまま名前になります。",
    "`[ ]`の中に`color: <色>`を書くと箱に色が、`icon: <アイコン>`を書くと名前の横にアイコンが付きます。2つ以上は`,`で区切ります。色は`blue`や`green`、アイコンは`user`や`db`のような名前で選びます。名前に`[`を、値に`,`か`]`を含める時は`\"`で囲みます。",
  ],
  en: [
    "Declare a box with `box <id> as <name> [note: <caption>]`. The id is how lines and actions point at the box, and the name and caption are what the diagram shows. Without `as <name>`, the id is the name.",
    'Inside the `[ ]`, add `color: <color>` to give the box a colour role and `icon: <icon>` to put an icon next to its name, separating two or more with `,`. Colours are role names such as `blue` or `green`, and icons are names such as `user` or `db`. Wrap a name in `"` when it contains `[`, and a value when it contains `,` or `]`.',
  ],
};
