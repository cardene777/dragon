/** 見本帳の部品の頁の、網の説明 (#3337、#3348、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "送ったカードが通る経路です。指定した2点の間を、最短の道で進みます。",
  en: "Try diagrams only. Write route <id>: <node> - <node>, <node> - <node> [from: <node>, to: <node>] before the first step to draw a network of nodes and lines. Name it in via of the input strip and a sent chip follows the path with the fewest nodes from from to to, and the lines it passes light up.",
};
