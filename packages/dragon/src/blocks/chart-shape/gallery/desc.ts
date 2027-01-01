/** 見本帳の部品の頁の、量の図の見た目の説明 (#3560)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "グラフの形です。棒、折れ線、円、ファネル、ウォーターフォール、ドットから選びます。",
  en: "Charts only. [shape: donut] on the first line draws shares as arc angles of a donut, [shape: bar] draws amounts as bar lengths, [shape: funnel] draws a count that shrinks stage by stage as funnel bars, [shape: dots] counts in dots, and [shape: line] draws how amounts change over time as lines. Write one of them, and it stays the same through the steps.",
};
