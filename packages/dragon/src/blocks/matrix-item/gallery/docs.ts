/** 使い方の頁の「2つの軸で置く図」の節の、課題の段落 (#3622) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "matrix",
  ja: [
    "分ける項目は、最初の`step`より前に`item <ID> as <名前>`で書き、「まだ置いていない」の一覧に並べます。ステップの中に`line <マス>: <項目>`と書くと、項目がそのマスへ移ります。`,`で区切ると、1行で複数の項目を置けます。後のステップで別のマスへ移すこともできます。",
    "項目の行に`[x: <横>, y: <縦>]`で0から10の点数を書くと、ステップの中の`line: <項目>`だけで、点数に合うマスに入ります。点数は小数第1位まで書けます。どちらの軸も、5以上が大きい側になります。点数のある項目を`line <マス>: <項目>`で置く時は、点数に合うマスを書きます。",
    "`line`に書いたマスや項目がない時と、1行に同じ項目を2度書いた時は、その位置を示すエラーになります。`as <名前>`を省くと、IDがそのまま名前になります。",
  ],
  en: [
    "Declare the items to sort before the first `step` as `item <id> as <name>`; they wait in the \"Not placed yet\" list left of the areas in written order. Write `line <area>: <item>` in a step and the item's card slides from the list into that area while the area lights up. List several items with `,` on one line; a placed card stays in its area in later steps, and writing it to another area in a later step moves it there.",
    "Give an item scores from 0 to 10 with at most one decimal place as `[x: <across>, y: <up>]`, and `line: <item>` in a step places it without naming an area, into the area its scores fall in. A score of 5 or more counts as the large side on each axis. A `line <area>: <item>` for a scored item is read only when the area matches its scores.",
    "A `line` that names an unknown area or item, or names the same item twice, is refused at that name. Leave out `as <name>` and the id becomes the name.",
  ],
};
