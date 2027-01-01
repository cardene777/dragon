/** 使い方の頁の「手順の図」の節の、判断と今回は通らない道の段落 (#3561) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "flow",
  ja: [
    "条件で分かれる手順を見せるには、最初の行を`flow <タイトル>`にします。手順は`box`、問いは`choice <ID> as <問い>`で宣言します。手順と問いは、ステップの矢印が着く順に上から下へ並びます。",
    "最初の`step`より前に書いた矢印は、今回は通らない道として破線になります。問いから出る矢印は、名前を付けて2本まで書けます。前の手順へ戻る矢印と、3つ以上に分かれる問いは書けません。戻る道がある時は、状態遷移図を使います。",
    "すべての道を見せるには、「はい」と「いいえ」の矢印を同じステップに2本書きます。先に書いた方が下へ、後に書いた方が横へ進みます。どちらも通る道なので、破線にはなりません。",
    "ステップで進む矢印は色を付けて描き、通り終えた矢印は線のまま残ります。長い問いは2行に折り返します。通らない道の先にある箱は、輪郭を破線にします。",
    "`carry`と`tag`を省くと、手紙の代わりに点が進みます。`[carry: coin]`と`[tag: <文字>]`を書くと、コインやタグが動きます。`[carry: none]`は何も動かしません。",
  ],
  en: [
    "To follow, step by step, a procedure that branches at decisions, start the first line with `flow <title>`. Declare each task with a `box` line and each decision with a `choice <id> as <question>` line; a choice is drawn as a diamond. Tasks and choices stack top to bottom in the order the step lines first reach them.",
    "Lines written before the first `step` line are paths not taken this time and are drawn dotted from the first step. A choice leads to at most two places and every line leaving it has a name. A dotted path to a box off the main path leaves the diamond from its right corner. Lines back to an earlier task and choices that split three ways are refused; draw loops in a state diagram.",
    "To show every path, write both answers of a choice in the same step. The two lines start at the same moment and the step mark runs down both paths. The line written first goes straight down as the main path and the line written after it branches to the side, so the boxes sit where they do in a diagram with a path not taken. A box reached this way keeps a solid border and full-color text.",
    "The line that moves in a step is drawn in blue, and the step mark, a dot, runs along it and vanishes when it arrives. A passed line stays dark, and a choice the dot reached is filled with light amber. A long question wraps onto two lines after a particle, a comma or a space, and a short one stays on one line. A box off the main path has a dotted border and a muted name.",
    "A line without `carry` or `tag` runs this dot instead of an envelope. `carry: coin` and `tag` run as the thing itself, with no dot on that line. `carry: none` draws only the line and runs nothing.",
  ],
};
