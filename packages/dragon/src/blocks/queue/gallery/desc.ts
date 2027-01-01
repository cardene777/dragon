/** 見本帳の部品の頁の、待ち行列の説明 (#3337、#3348、#3453、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "処理の順番を待つカードの列です。入った順か、指定した値の大きい順に並びます。",
  en: "Try diagrams only. Write queue <id> [order: <field>, accept: <name>] before the first step to draw a line where chips wait. With order, chips sort from the highest value of that field at the top; without it, they keep the order they came in. With accept, the input strip sends only chips with those names, and the send button cannot be pressed for any other name. Wrap two or more names as accept: \"<name>, <name>\". line <queue>: <chip>, <chip> in a step writes its contents.",
};
