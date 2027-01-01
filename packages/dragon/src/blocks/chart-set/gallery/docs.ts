/** 使い方の頁の「量の図」の節の、値の段落 (#3560、`set none` は #3635) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "chart",
  ja: [
    "`set <ID>: <値>`は項目の値です。ステップの中に、0以上の数を単位を付けずに書きます。ステップを進めると、前の値から新しい値へ動きます。`set`を書かない項目は前の値のままで、まだ値のない項目は表示しません。",
    "円グラフ、横棒グラフ、ドットの図では、ステップの中に`set none: <数>`と書くと、どの項目にも入らない数を灰色で表示します。ファネル図では使えません。",
  ],
  en: [
    "`set <id>: <value>` inside a step is the value of the item, a number of 0 or more written without a unit. Going to the next step moves the arcs and bars from the previous values to the new ones. An item without `set` keeps its previous value, and an item with no value yet shows no arc or bar.",
    "Donuts, bars and dots take `set none: <count>` inside a step for the count in none of the items. A donut or a bar draws it as a grey arc or bar after the items, and dots leave those dots grey in the box of the whole. A funnel refuses `set none` as it refuses an item that is not declared.",
  ],
};
