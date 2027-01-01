/** 見本帳の部品の頁の、役の説明 (#3351、#3348、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "担当表で、作業を行う人や役割を示します。ステップの中に書くと、その役割が光ります。",
  en: "Lineup diagrams only. Write role <id> [note: <text>] before the first step and a role card sits above the boxes. Write role <id> in a step and the card lights up in that step.",
};
