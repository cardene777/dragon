/** 見本帳の部品の頁の、判断の説明 (#3561)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "はい、いいえなどで道が分かれる問いです。通らない道は破線で描きます。",
  en: "Flow diagrams only. Write choice <id> as <question> before the first step to declare a diamond that holds the question. A choice leads to at most two places, and each line that leaves it carries a name such as yes or no. The line taken in a step goes down, and a line written before the first step leaves the diamond to the right as a dotted path not taken.",
};
