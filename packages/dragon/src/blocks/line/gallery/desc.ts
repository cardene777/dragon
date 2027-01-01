/** 見本帳の部品の頁の、列の並びの説明 (#3239、#3348、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "担当表の列に、どのカードがあるかを示します。ステップが進むと、カードが列の間を動きます。1列に12枚まで置けます。",
  en: "Lineup diagrams only. Write line <lane>: <chip>, <chip> in a step and the chips of that lane line up in the order written. A chip that was in another lane slides over from its seat, and a chip that was nowhere pops in. A lane holds up to 12 chips.",
};
