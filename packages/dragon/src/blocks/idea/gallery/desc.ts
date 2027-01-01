/** 見本帳の部品の頁の、考えの説明 (#3619)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "マインドマップの考えです。中心のテーマから、枝分かれして広がります。",
  en: "Mind maps only. Write idea <id> as <name> of <parent> in a step and the idea comes into full colour in that step while a branch line grows from its parent. The idea without of is the centre; its branches split left and right and spread four ways, and leaves sit outside their branch. A [color: <color>] on a branch carries over to its line and the frames of its leaves.",
};
