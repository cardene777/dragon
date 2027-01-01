/** 見本帳の部品の頁の、集まりの円の説明 (#3620)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "ベン図の円です。1つの円が1つの集合を表し、重なった所が両方に入るものになります。",
  en: "Set overlap diagrams only. Write item <id> as <name> [color: <color>] before the first step to declare a set, and set <id>: <count> in a step makes its circle appear. set <id> & <id>: <count> is the count of an overlap, and that region lights up in that step. set none: <count> is the count in no set, shown in the frame outside the circles. A diagram takes 2 or 3 sets.",
};
