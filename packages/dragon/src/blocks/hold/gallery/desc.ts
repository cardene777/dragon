/** 見本帳の部品の頁の、槽の説明 (#3389、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "だれが何をいくら持っているかを表す残高です。お金やトークンが動くと、残りの額が自動で変わります。",
  en: "Pipe diagrams only. Write hold <owner>: <amount> <token> before the first step and a tank sits under the owner, its level showing the amount. move <token contract>: <amount> <from> -> <to> in a step moves the balance, and mint and burn add to it and take from it. A layout <shape> line chooses how token boxes and tanks are placed.",
};
