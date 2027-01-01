/** 見本帳の部品の頁の、葉と札の説明 (#3233、#3348、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "ツリーのいちばん下の箱です。値を書くと、箱の中に表示します。",
  en: "Tree diagrams only. Write leaf <id> [hash: <value>] in a step and a leaf box appears in that step. A leaf with a value shows the value in the box and its id on a card below. The card is there from the first step.",
};
