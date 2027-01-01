/** 見本帳の部品の頁の、量の目盛りの説明 (#3880)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "上限のある量を、箱の下の横棒で見せます。上限を超えた分は赤くなります。",
  en: "A bar under the box that holds an amount with a limit. Each step sets the total, and the part over the limit grows in red.",
};
