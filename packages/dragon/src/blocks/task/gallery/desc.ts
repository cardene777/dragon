/** 見本帳の部品の頁の、作業の棒の説明 (#3562)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "作業の期間を表す横棒です。名前と、何日目から何日目までかを表示します。",
  en: "Time diagrams only. A task <id> as <name> <range> line declares a task on its own row, drawn as one thick bar over the ticks of the range. The name sits to the left and the first and last tick names (such as Day 1–3) inside the bar, and the bar fills as the needle passes. The axis uses the same tick names, each centered on its tick. Mixed with rows of marks, the rows keep the declared order from top to bottom.",
};
