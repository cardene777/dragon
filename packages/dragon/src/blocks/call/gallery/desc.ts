/** 見本帳の部品の頁の、呼び出しの種類の説明 (#3389、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "スマートコントラクトの呼び出し方です。処理だけを借りる呼び出しと、値を書き換えられない呼び出しを区別します。",
  en: "Pipe diagrams only. Add [call: delegate] to a call line for a call that borrows code, or [call: static] for a call that cannot write.",
};
