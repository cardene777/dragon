/** 使い方の頁の「量の図」の節の、項目の段落 (#3560) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "chart",
  ja: [
    "`item <ID> as <名前> [color: <色>]`で、比べる項目を宣言します。最初の`step`より前に書いた順に並び、8個まで書けます。円グラフでは12時の位置から時計回りに、横棒グラフでは上から順に並びます。`color`を省くと、書いた順に色が付きます。",
  ],
  en: [
    "`item <id> as <name> [color: <color>]` is an item to compare, placed in the order declared before the first `step`. A donut lays the arcs clockwise from 12 o'clock and shows the names in its legend, and a bar chart stacks the bars from the top with each name on the left. An item without `color` gets a color in the order declared. A chart takes from 1 to 8 items.",
  ],
};
