/** 見本帳の部品の頁の、確認の説明 (#3389、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "先へ進んでよいかを確かめる条件です。数どうしの条件は、合っているかをdragonが計算します。",
  en: "Pipe diagrams only. check <who>: <left> <op> <right> in a step shows a gauge under the checker. dragon compares numbers itself, and a check of anything else fails only with [fail].",
};
