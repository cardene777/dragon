/** 見本帳の部品の頁の、換算の説明 (#3389、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "額の計算や通貨の換算です。元の値と計算した値を並べて表示します。",
  en: "Pipe diagrams only. calc <who>: <in> -> <out> in a step shows a card with the input, the output and the rate under the converter.",
};
