/** 見本帳の部品の頁の、2つの軸で置く図の課題の説明 (#3622)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "4象限マトリクスのマスに入れる項目です。",
  en: "Two-axis matrices only. Write item <id> as <name> before the first step and the item's card waits in the list left of the areas, in written order. Write line <area>: <item> in a step and the card slides from the list into that area while the area lights up.",
};
