/** 見本帳の部品の頁の、部品を横に並べる行の説明 (#3429、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "シミュレーション図の部品を、左から横に並べます。幅が足りない時は、縦に積みます。",
  en: "Try diagrams only. Write side <part>, <part> before the first step and the named route, queue, chain, and log parts sit left to right in the written order when the frame is wide. A queue takes only the width its chips need and leaves the rest to the route, chain, and log. When the frame is too narrow for readable text, they stack from the top as before.",
};
