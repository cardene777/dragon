/** 見本帳の部品の頁の、量の帯の説明 (#3626)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "量が分かれていく先を示す帯です。太さが量を表します。",
  en: "Sankey diagrams only. A <source> -> <target>: <amount> line in a step joins a source and a target declared with box lines. The number at the start of the label is the amount; a band as wide as the amount grows in that step from the source bar to the target bar in a column to the right, and an amount chip travels along it. A line back to an earlier column and a box sending out more than comes in are refused.",
};
