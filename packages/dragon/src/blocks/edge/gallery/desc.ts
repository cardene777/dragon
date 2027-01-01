/** 見本帳の部品の頁の、線の説明 (#3345、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "箱から箱へ引く矢印です。1つのステップに何本でも書け、書いた順に引かれます。",
  en: "A line from the sending box to the receiving box. A step can hold any number, drawn in the order written.",
};
