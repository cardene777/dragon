/** 見本帳の部品の頁の、入力の帯の説明 (#3337、#3348、#3441、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "読者が値を入力する欄です。入力した値は、送信ボタンを押すとカードになって待ち行列へ進みます。選択肢から選ぶ欄にもできます。",
  en: "Try diagrams only. Write ask <field>, <field> [into: <queue or field>, via: <network>] before the first step and a strip with an input per field and a send button appears. When the reader types values and sends, a chip named by the first field's value enters the queue in into. Add a choose <field>: <value>, <value> line and that field becomes a pick from the written choices. Name a field with a choose line in into, and the chip enters the queue whose id matches the value picked for that field. ask <value>, <value> in a step sends one as the author's example.",
};
