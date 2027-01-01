/** 見本帳の部品の頁の、ETHの送金の説明 (#3389、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "呼び出しと一緒に送るETHです。呼び出しが失敗すると、元に戻ります。",
  en: "Pipe diagrams only. Add [value: <amount> ETH] to a call line to send ETH along with the call.",
};
