/** 使い方の頁の「2つの軸で置く図」の節の、軸と区画の段落 (#3622) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "matrix",
  ja: [
    "2つの軸で項目を4つのマスに分けるには、最初の行を`matrix <タイトル>`にします。最初の`step`より前に、`axis <名前> [from: <小さい側>, to: <大きい側>]`を横軸、縦軸の順に2行書きます。横軸は左から右へ、縦軸は下から上へ大きくなります。軸の行に`reverse: yes`を付けると、向きが逆になります。",
    "最初の行を`matrix <タイトル> [shape: scatter]`にすると、項目を0から10の目盛りの上に点で表示し、左に点数の表を並べます。表が要らない時は`[shape: scatter, table: none]`にします。狭い画面では、表が上、点の図が下になります。",
    "マスは`box <ID> as <名前>`でちょうど4つ書きます。書いた順に、左上、右上、左下、右下に並びます。`[note: <説明>]`を付けると、名前の下に説明が入ります。マスの色は位置で決まるので、ほかの設定は書けません。軸が2本でない時や、マスが4つでない時は、多い行や足りない行を示すエラーになります。矢印と`strip`の行も書けません。",
  ],
  en: [
    "To sort items into four areas by two measures, start the first line with `matrix <title>`. Before the first `step`, write `axis <name> [from: <low end>, to: <high end>]` twice, the horizontal axis first and then the vertical one. The horizontal arrow runs below the areas from left to right and the vertical arrow left of them from bottom to top, with the axis name and both ends outside the axis. Add `reverse: yes` to an axis line and that axis puts large values on the left or at the bottom, with its arrow pointing that way.",
    "Start with `matrix <title> [shape: scatter]` to plot each item as a dot at its scores on axes ruled from 0 to 10, with a table of the items and their scores on the left. `[shape: scatter, table: none]` leaves the table out, and a narrow frame stacks the table above the plot.",
    "Write exactly four areas as `box <id> as <name>`; they go top left, top right, bottom left and bottom right in written order, with the name at the top left of each area. `[note: <text>]` shows a small line under the name; an area's color comes from its spot, so it takes no other attribute. A matrix without exactly two axes or four areas is refused, naming the line that is extra or the spot that is short. Line and strip lines are not allowed.",
  ],
};
