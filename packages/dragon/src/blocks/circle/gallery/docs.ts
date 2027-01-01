/** 使い方の頁の「集合の重なりの図」の節の、集まりと数と重なりの段落 (#3620、点で数える見た目は #3635) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "venn",
  ja: [
    "2つか3つの集合の重なりを見せるには、最初の行を`venn <タイトル>`にします。集合は、最初の`step`より前に`item <ID> as <名前>`で宣言します。2つなら左右に、3つなら左上、右上、下に並びます。`[color: <色>]`で円の色を選べます。省くと、書いた順に色が付きます。",
    "ステップの中の`set <ID>: <数>`は集合全体の数です。初めて書いたステップで円が表示されます。`set <ID> & <ID>: <数>`は重なりの数で、そのステップの間は重なった部分が光ります。3つすべての重なりは、`set <ID> & <ID> & <ID>: <数>`と書きます。",
    "円の中には、全体と重なりから計算した、その集合だけの数を表示します。重なりを後のステップで書く部分は、そのステップまで数を表示しません。`set none: <数>`は、どの集合にも入らない数です。重なりの数が集合の数より大きい時と、集合が2つか3つでない時はエラーになります。",
    "最初の行を`venn <タイトル> [shape: dots]`にすると、数を点で表示します。2つ以上の集合に入る点は、それぞれの集合の色で塗り分けます。どこにも入らない点は灰色です。1つの点が表す件数は、点が100個ほどになるように自動で決まり、`[shape: dots, unit: <数>]`で指定することもできます。",
  ],
  en: [
    "To show, step by step, how two or three sets overlap and how many fall in each region, start the first line with `venn <title>`. Declare the sets with `item <id> as <name>` lines before the first `step` line; two sets sit left and right, and three sets sit top left, top right and bottom, as circles of the same size. `[color: <color>]` sets the circle color, and a set without it gets a color in the order declared.",
    "`set <id>: <count>` in a step is the count of a set; its circle appears in the step where it is first written, with the name and count outside the circle. `set <id> & <id>: <count>` is the count of an overlap; that region lights up for that step and a chip shows the count. Write the overlap of all three as `set <id> & <id> & <id>: <count>`.",
    "Each region shows the count only in it, worked out from the totals and the overlaps. A region that depends on an overlap written in a later step shows no count until that step. `set none: <count>` is the count in no set, shown from that step at the bottom left of the frame outside the circles. An overlap larger than a set it overlaps, and a diagram with fewer than 2 or more than 3 sets, are refused.",
    "Start the first line with `venn <title> [shape: dots]` to count with dots instead of circles. Empty dots wait in the box of the whole, each step moves dots into a cluster for each set and each overlap, and a dot in two or more sets is painted in slices of their colors. The dots of `set none` stay grey in the box. `[shape: dots, unit: <count>]` sets how many each dot stands for, and without it the diagram picks a number that makes about 100 dots.",
  ],
};
