/** 使い方の頁の「箱」の節の、押すと出る札の段落 (#3877)。列の図の段落は #4040 */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "boxes",
  ja: [
    "シーケンス図、構成図、状態遷移図、Gitのブランチ図、タイムライン、ツリー図、フロー図では、最初の行に`[note: pop]`を付けると、箱の`note`を押した時だけ表示します。`note`のある箱には、右上にiの印が付きます。説明が長くても、箱の大きさは変わりません。説明は、外側か閉じるボタンを押すか、次のステップへ進むと閉じます。",
    "この設定では、箱に`example: <例>`も書けます。説明の下に例を表示します。`[note: under]`は、名前の下に説明を表示する設定で、何も書かない時と同じです。`[note: pop]`のない図で`example`を書くとエラーになります。印刷では、すべての説明を図の下に並べます。",
    "判定表でも、最初の行に`[note: pop]`を付けると、`note`のある条件と例の名前の横にiの印が付きます。押すと説明が開きます。`note`のある行には`example`も書けます。表を横に動かすと、説明は閉じます。",
    "担当表では、`[note: pop]`を付けても、列の値とカードの凡例は表示したままです。上限のある量の内訳だけが、押すと開く形になります。",
  ],
  en: [
    "In sequence, architecture, state, git, time, tree and flow diagrams, `[note: pop]` on the first line stops drawing a box's `note` under its name and shows it on a card that opens just below the box when you click it. Only a box with `note` gets a round i mark at its top right, and a long note no longer widens the box. The card holds the box name and the whole `note`, and closes when you click outside it or its close icon, or move to another step.",
    "A box in such a diagram also takes `example: <example>`, shown as a gray band at the bottom of the card. `[note: under]` draws the note under the name, the same as writing nothing. `example` on a box of a diagram that does not use cards is refused with the line named. When printed, every card is drawn open and listed below the diagram with its box name, not over the diagram.",
    "In a judge table, `[note: pop]` on the first line puts a round i mark right after the name of each rule heading and case that has `note`, and clicking that cell opens a card just below it. A rule card holds the rule number, the rule name, and the whole `note`, and a case card holds the case name and the whole `note`. A rule or case line with `note` also takes `example`. The case `note` is no longer drawn under the name, and the card also closes when the table scrolls sideways.",
    "A lineup diagram also takes `[note: pop]`, but its lane values and the legend of its chips stay as they are, and only the gauges get breakdown cards.",
  ],
};
