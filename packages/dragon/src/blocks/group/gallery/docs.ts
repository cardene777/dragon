/** 使い方の頁の「区画」の節の段落 (#3345) と、構成図の絵柄と名前の書き方の段落 (#3633) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "regions",
  ja: [
    "構成図では、箱をグループにまとめられます。`group <ID> as <名前> [note: <説明>]`と`end`の間に書いた箱が、グループの中に置かれます。",
    "グループにも`color:`と`icon:`を付けられます。店と倉庫、チェーンとネットワークのように、持ち主や置き場所の境目を見せる時に使います。",
    "同じグループの箱を離して書く時は、同じ`group <ID>`をもう一度書きます。2度目はIDだけを書きます。",
    "クラウドサービスのアイコンを使う時は、提供元の最新のアイコンと正式な名前を使ってください。色付きのSVGは、`dragon icon <file.svg>`でブロックの定義に変換し、図の先頭に書くと、元の色のまま使えます。箱の名前は、最初に出る時は略さずに書き、2回目からは短い名前にします。",
  ],
  en: [
    "In an architecture diagram, boxes can be placed in regions. Open a region with a `group <id> as <name> [note: <note>]` line and close it with an `end` line, and the boxes on the `box` lines in between go inside it.",
    "Regions can also take `color:` and `icon:`. Use them to show where ownership or placement changes, such as between chains and a network, or a shop and a warehouse.",
    "When boxes of the same region are not next to each other, open the same `group <id>` again and write the rest of its boxes. The second time, write only the id, and give the name and attributes only the first time.",
    "When you draw with a cloud provider's icons, use the latest icons and names from the provider. Turn a colored icon you have into a block definition with `dragon icon <file.svg>`, write it at the head of the diagram, and the box shows the icon in its own colors. Do not abbreviate a box name the first time it appears; use the short name only after that.",
  ],
};
