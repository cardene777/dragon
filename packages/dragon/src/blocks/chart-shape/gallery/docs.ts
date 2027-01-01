/** 使い方の頁の「量の図」の節の、見た目の段落 (#3560、点で数える見た目は #3635、折れ線の見た目は #3802) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "chart",
  ja: [
    "`chart <タイトル> [shape: donut]`は割合を円グラフで、`chart <タイトル> [shape: bar]`は量を横棒グラフで表します。円グラフの割合は、整数に丸めて表示します。横棒グラフは、いちばん大きい値をいちばん長い棒にします。形は必ず1つ選び、途中のステップでは変えられません。",
    "`chart <タイトル> [shape: funnel]`は、段階ごとに数が減る様子をファネル図で表します。項目は宣言した順に上から並びます。前の段階に対する割合と減った数を表示し、最後のステップでは、最初から最後まで残った割合も表示します。前の段階より大きい値や、どのステップにも値のない段階はエラーになります。",
    "`chart <タイトル> [shape: dots]`は、件数を点の数で表します。始めに空の点を並べ、ステップごとに、項目の件数の分だけ点が集まります。1つの点が表す件数は、点が100個ほどになるように自動で決まります。`[shape: dots, unit: <数>]`で指定することもできます。1つのステップで点が200個を超えるとエラーになります。",
    "`chart <タイトル> [shape: line]`は、時間による量の変化を折れ線グラフで表します。項目ごとに1本の線を引き、ステップのタイトルが横軸の目盛りになります。ステップを進めると線が次の点まで伸び、値を書かないステップでは前の値が続きます。ステップが1つだけの図、値のない項目、`set none`はエラーになります。",
  ],
  en: [
    "`chart <title> [shape: donut]` draws the share of each item as the angle of an arc of a donut, with the step name in the middle of the ring and the names and rounded percentages in the legend. `chart <title> [shape: bar]` draws the amount of each item as the length of a bar, makes the bar of the largest value the longest, and shows each value at the end of its bar. Write one of the shapes, and it stays the same through the steps.",
    "`chart <title> [shape: funnel]` draws a funnel, where the count shrinks stage by stage, and stacks the items from the top as stages in the order declared. A stage's bar appears in the step that sets it, left-aligned and as long as its value compared with the first stage. The gap to the stage above stays as a pale bar with the number who left, and the rate kept from the stage above shows beside the count. The last step adds a row with the share of the first stage that made it to the last one. A value larger than the stage above, and a stage that never gets a value, are errors when the notation is read.",
    "`chart <title> [shape: dots]` counts with dots. The box of the whole holds empty dots from before the first step, and in the step that sets an item, that many dots move from the box to the item's cluster, with its name and exact count under it. The diagram picks how many each dot stands for (1, 2 or 5 times a power of 10) so that the dots come to about 100, and shows it at the top of the box beside the total. Write `[shape: dots, unit: <count>]` on the first line to choose it yourself. A step with more than 200 dots is an error when the notation is read.",
    "`chart <title> [shape: line]` draws how amounts change over time as a line chart. Each item gets one line in its own color and its name in the legend at the top, each step is one point on the time axis, and the step titles label that axis. The value axis runs from 0 up to the largest value rounded up to a step of 1, 2, 2.5 or 5 times a power of 10. Going to the next step draws each line from the previous point to the new one and shows the step's value beside the point. A step without a value keeps the previous one. A line chart with a single step, an item that never gets a value, and `set none` are errors when the notation is read.",
  ],
};
