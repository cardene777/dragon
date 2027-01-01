/** 見本帳の部品の頁の、節目の説明 (#3165、#3348、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "タイムラインの節目です。目盛りの下に旗を置き、状態を書き添えます。",
  en: "Time diagrams only. point <id> at <unit> puts a flag circle under the marks of that unit. note inside a step changes its state and the color of the circle, and lines can join two points.",
};
