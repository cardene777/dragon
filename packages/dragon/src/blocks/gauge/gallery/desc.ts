/** 見本帳の部品の頁の、量の目盛りの説明 (#3880)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "上限のある量を、量を持つ箱のすぐ下の横の棒と「40 / 100 USDC」の字で見せる。段の中のsetで総量を書くと棒が動き、上限を超えた段は超えた分が赤く伸びて赤い札が出る。",
  en: "Shows an amount with a limit as a bar and a text such as 40 / 100 USDC just below the box that holds it. set in a step moves the bar to the total, and a step over the limit grows the extra part in red with a red label.",
};
