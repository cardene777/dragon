/** 見本帳の部品の頁の、印の列の説明 (#3165、#3348、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "タイムラインの目盛りごとに並ぶ印です。印ごとに色を変えたり、空きにしたりできます。",
  en: "Time diagrams only. Declare rows from top to bottom with row lines; each unit gets a thin mark, filled once the needle passes it. Units listed in empty get an empty mark, and mark inside a step recolors marks.",
};
