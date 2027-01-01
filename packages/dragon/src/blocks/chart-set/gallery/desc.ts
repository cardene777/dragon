/** 見本帳の部品の頁の、量の図の値の説明 (#3560)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "項目の値です。ステップを進めると、棒や線が新しい値へ動きます。",
  en: "Charts only. set <item>: <value> in a step writes the value of the item for that step. Going to the next step moves the arcs and bars from the previous values, and an item not written keeps its previous value.",
};
