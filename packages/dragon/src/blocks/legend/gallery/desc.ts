/** 見本帳の部品の頁の、凡例の説明 (#3351、#3348、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "担当表のカードが何を表すかを、図の下で説明します。同じ説明は1行にまとまります。",
  en: "Lineup diagrams only. Add [note: <text>] to an item line and the legend under the diagram explains the chip. Chips with the same note share one row in the color of the first chip.",
};
