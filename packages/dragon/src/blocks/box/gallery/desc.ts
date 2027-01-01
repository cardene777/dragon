/** 見本帳の部品の頁の、箱の説明 (#3345、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "図に登場する人、物、システムなどを1つずつ表します。矢印は、箱に付けたIDどうしを結びます。",
  en: "A box line places one thing in the diagram. Write a tag and the name to show; edges use the tag.",
};
