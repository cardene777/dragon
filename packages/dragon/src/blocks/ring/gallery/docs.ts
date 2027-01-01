/** 使い方の頁の「回り続ける図」の節の、輪と弧と輪の真ん中の段落 (#3623) と、時計の文字盤 (#3638) と輪を開いた帯 (#3639) の見た目の段落 */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "cycle",
  ja: [
    "同じ手順を繰り返す流れを見せるには、最初の行を`cycle <タイトル>`にします。手順は、最初の`step`より前に`box <ID> as <名前>`で宣言します。2つから8つまで書け、上から右回りに並びます。`[note: <説明>]`は名前の下の説明に、`[color: <色>]`は箱の色になります。",
    "`[shape: ring]`は、丸い輪の形です。前の手順へ戻る矢印も書けます。途中の手順を飛ばして先へ進む矢印と、自分へ戻る矢印は書けません。戻る理由は`sell -> shelf: 売り切れ`のように書きます。",
    "`[shape: groups]`は、手順を2から5つのまとまりに分けて囲みます。形を省いても、手順が5つ以上あり、1つのステップに2つ以上の手順が入る図では、この形になります。",
    "`[shape: center]`は、今の手順を中央に大きく表示します。手順が3つから8つの時に使えます。再生していない時は、`[main]`を付けた手順か、最初の手順を表示します。`strip`や戻る矢印が必要な時は、`[shape: ring]`を使います。",
    "手描き風の見た目では、何も指定しない矢印は線を引く動きだけになります。`[carry: package]`は荷物が、`[carry: from]`は出発する箱のアイコンが、`[tag: <文字>]`は文字のタグが動きます。",
    "`strip <タイトル>: <項目>, <項目>`を書くと、輪の真ん中に値を表示します。ステップの中の`set <項目>: <値>`で値が変わります。最初の項目は大きく、2つめからは小さく表示します。項目の名前は表示しないので、値だけで意味が伝わるように書きます。`set <項目> [tag: <文字>]`のタグも、値と同じ場所に表示します。",
    "最初の行を`cycle <タイトル> [shape: clock]`にすると、手順を時計の文字盤に並べます。すべての手順に`[time: 25min]`のように長さを書きます。単位は`ms`、`s`、`min`、`h`、`d`です。手順は12時の位置から右回りに、長さに合わせた幅で並びます。",
    "時計の針は、ステップごとに、その手順の始まりを指します。1周する間に通った手順は、色が付いたまま残ります。`[shape: clock, turn: left]`にすると左回りになります。`turn`は`[shape: clock]`でだけ使えます。スマートフォンの幅では、文字盤に番号を表示し、名前と長さの一覧を下に並べます。",
    "最初の行を`cycle <タイトル> [shape: band]`にすると、1周を1本の帯にして、手順を左から右へ並べます。すべての手順に`[time: <長さ>]`を書くと、帯の上に開始時刻の目盛りが付きます。長さは、すべての手順に書くか、どの手順にも書かないかのどちらかにします。",
    "帯は1周ごとに上から下へ積まれ、まだ来ていない回は薄く表示します。帯の左には、`strip`のタイトルとその回の値が入ります。最後の手順の次は、1つ下の帯の最初の手順へ進みます。`turn`は使えません。スマートフォンの幅では、帯に番号を表示し、名前と長さの一覧を下に並べます。",
  ],
  en: [
    "To follow, step by step, a flow that goes around the same steps again and again, start the first line with `cycle <title>`. Declare the steps with `box <id> as <name>` lines before the first `step` line; they sit on a ring clockwise from the top in the order written. A ring takes 2 to 8 steps. `[note: <text>]` goes under the box name and `[color: <color>]` sets the box color.",
    "Use `[shape: ring]` to keep an explicit ring or to show a return to an earlier task. A forward line goes to the next task, and the last task can go back to the first. Write an optional reason on a return, for example `sell -> shelf: Out of stock`.",
    "Use `[shape: groups]` to show two to five named stages as panels. With no explicit shape, diagrams of five or more tasks use panels when the stage count fits and at least one stage contains multiple tasks.",
    "Use `[shape: center]` to give the current task a large card in a ring of three to eight tasks. On arrival, the current card contents fade out upward and the next contents appear from below. The still shows the `[main]` task or the first task. Use `[shape: ring]` for a strip or a return.",
    "In the handwritten design, a line without cargo draws its shaft and then its arrowhead. `[carry: package]` sends a package, `[carry: from]` sends the source icon, and `[tag: <text>]` sends a text tag.",
    "With `strip <title>: <field>, <field>`, the strip title and the field values go in the middle of the ring instead of under the diagram. `set <field>: <value>` in a step changes a value; the first field shows large and the others show smaller. Field names are not shown, so write values that read on their own. A value that changes after it was first written shows in the color of that step's box while the step lasts. The text of a `set <field> [tag: <tag>]` shows where the value goes.",
    "Start the first line with `cycle <title> [shape: clock]` to set the steps on a clock dial instead of a ring. Each step `box` line takes the length of the step, such as `[time: 25min]`, written as a number other than 0 and a unit (`ms`, `s`, `min`, `h` or `d`). Every step needs a length, and the steps sit clockwise from 12 o'clock as arcs as long as they take. The numbers around the dial count from 0 at round steps in the largest unit written.",
    "The dial has one hand. In each step it points at the start of that step's arc, and the chip of a line rides the tip of the hand. The arcs entered in the current round, until the hand passes 12 o'clock, stay lit in their step colors. `[shape: clock, turn: left]` turns the dial counterclockwise, and `turn` can be written only with `[shape: clock]`. At a phone width the step numbers sit outside the dial in place of the names, and a list of numbers, names and lengths sits below the dial.",
    "Start the first line with `cycle <title> [shape: band]` to unroll the ring into a band, with the steps left to right in the order written as chevrons of equal width. Names sit below the chevrons and step numbers above. With `[time: <length>]` on every `box`, a scale over the band marks when each step starts, counted from 0 in the largest unit that writes every mark as a whole number or with one decimal. Write a length on every step or on none.",
    "Each round gets its own band, stacked top to bottom, and a round that has not started yet stays faint. The head of each band shows the strip title and the field values of that round. The chip of a line runs along the middle of the band from chevron to chevron, and the chevron it reaches stays lit. The line from the last step to the first one follows a return arrow from the right end down to the left end of the next band. `turn` cannot be written. At a phone width the chevrons shrink with the step numbers inside, and a list of numbers, names and lengths sits below the bands.",
  ],
};
