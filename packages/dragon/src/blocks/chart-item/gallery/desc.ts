/** 見本帳の部品の頁の、量の図の項目の説明 (#3560)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "グラフで比べる項目です。8個まで書けます。",
  en: "Charts only. Write item <id> as <name> [color: <color>] before the first step to declare an item to compare. A donut shows the name in its legend, and a bar chart shows it left of the bar. A chart takes up to 8 items.",
};
