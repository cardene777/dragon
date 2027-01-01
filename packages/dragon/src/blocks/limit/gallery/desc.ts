/** 見本帳の部品の頁の、箱の上限の説明 (#3624)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "担当表の列に置けるカードの上限です。1から12まで指定でき、超えるとエラーになります。",
  en: "Lineup diagrams only. Write box <id> [limit: <number>] and the box holds at most that many chips. The limit is from 1 to 12, and a line that puts more chips in the box is an error.",
};
