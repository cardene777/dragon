/** 見本帳の部品の頁の、呼び出しの管の説明 (#3389、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "お金の流れ図の呼び出しと、その戻り値です。呼び出しの中から、さらに別の呼び出しもできます。",
  en: "Pipe diagrams only. <caller> -> <callee>: <text> in a step opens a call pipe above the name cards, and return <returner>: <value> closes it. Deeper calls run lower, and changes become final when the outermost call returns.",
};
