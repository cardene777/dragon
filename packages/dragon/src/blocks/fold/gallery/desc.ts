/** 見本帳の部品の頁の、畳みの説明 (#3389、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "長い呼び出しの中身を1つの箱にまとめます。箱を押すと開きます。",
  en: "Pipe diagrams only. Add [fold] to a call line and the steps inside that call fold into one box. Click the box to open it.",
};
