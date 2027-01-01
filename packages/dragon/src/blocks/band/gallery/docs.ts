/** 使い方の頁の「量の行き先の図」の節の、出どころと行き先と量の帯の段落 (#3626) と、段ごとの帯の見た目の段落 (#3641) と、面積で割る四角の見た目の段落 (#3642) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "sankey",
  ja: [
    "1つの量がどこへどれだけ分かれるかを見せるには、最初の行を`sankey <タイトル>`にします。元になる箱と分かれた先の箱は、最初の`step`より前に`box <ID> as <名前>`で宣言します。入ってくる矢印のない箱が左に並び、分かれた先は右へ順に並びます。`[color: <色>]`は、その箱と、箱へ入る帯の色になります。",
    "ステップの中に`<元> -> <先>: <量>`と書くと、元から先へ帯が伸びます。矢印の名前の最初の数が量になり、`40%`は40、`1,200円`は1200として読みます。帯の太さは量に比例し、書いた順に上から並びます。",
    "元になる箱の量は出ていく量の合計、分かれた先の箱の量は入ってくる量の合計です。矢印の名前が数で始まらない時、たどると元の箱へ戻る時、入る量より出る量が多い時はエラーになります。1つの図では、量の単位をそろえてください。",
    "最初の行を`sankey <タイトル> [shape: rows]`にすると、ステップごとに全体を横の帯で表し、上から順に積みます。帯はその時点の内訳で区切られ、幅が量を表します。まだ分けていない量は、`残り16時間`のように灰色で表示します。名前が入りきらない時は、帯の下に凡例が並びます。",
    "最初の行を`sankey <タイトル> [shape: treemap]`にすると、全体を1つの四角で表し、ステップごとに量の面積で分けます。分けた先をさらに分けると、その四角の中が細かく区切られます。まだ分けていない量は、`残り48GB`のように灰色で表示します。名前が入りきらない時は、図の下に凡例が並びます。",
  ],
  en: [
    "To show, step by step, where one amount goes and how much goes to each place, start the first line with `sankey <title>`. Declare the sources and targets with `box <id> as <name>` lines before the first `step` line. Boxes no line goes into sit in the left column, and each target sits in a column to the right of its source. `[color: <color>]` sets the color of the bar and of the bands going into that box.",
    "A `<source> -> <target>: <amount>` line in a step grows a band from the source bar to the target bar in that step, and an amount chip travels along it. The number at the start of the label is the amount: `40%` reads as 40 and `1,200` as 1200. A band takes the share of the source bar that its amount makes up, and the bands stack down the source bar in the order written.",
    "A box with no source holds the sum of what leaves it, and a target holds the sum of what comes in. A label that does not start with a number, a line whose flow leads back to a box it came from, and a box sending out more than comes in are refused. Write every amount in one diagram in the same unit.",
    "Start the first line with `sankey <title> [shape: rows]` to stack one full-width bar per step from the top. Each row is split into the sections that the lines so far have cut, and a section is as wide as its share of the total of the boxes with no source. Sections that split off in that step and those of the last row show their name and amount, and sections carried over from the step before are faint bars with no text. What a box with no source has not handed out yet is a gray bar that reads like `16h left`, and the band coming down from the row above and the amount chip are drawn only for the new sections. A name that does not fit its section is listed under that row's bar with a color mark.",
    "Start the first line with `sankey <title> [shape: treemap]` to make the whole amount one square and cut it into areas by amount, step by step. The part not split yet is cut across its longer side by the share of the amount, and lines written in the same step from the same source carve out one strip as large as their total that is divided in the order written. When a target section is split again, its frame and name chip stay and the inside below the chip is divided into the child sections. Sections show their name and amount, and no amount chip is drawn. What a box with no source has not handed out yet is a gray section that reads like `48GB left`, and a name that does not fit its section is listed under the square with a color mark.",
  ],
};
