/** 見本帳の部品の頁の、記録の列の説明 (#3441、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "ボタンを押して決まったことを、番号付きの記録として並べます。条件がそろったかどうかも表示できます。",
  en: "Try diagrams only. Write log <id> [all: <field> = <value>, yes: <mark>, no: <mark>] before the first step and name it in a button's into, and the button gathers the top take chips of its queue into one numbered record. A record holds only its number and the names and field values of its chips, with no prev or hash unlike a chain. With all, a record shows the yes mark when that field of every chip in it has the value, and the no mark when even one differs.",
};
