/** 使い方の頁の「箱」の節の、箱の並びと生存線の段落 (#3345) と、時系列図の見た目を選ぶ段落 (#3720) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "boxes",
  ja: [
    "箱は、宣言した順に左から並びます。シーケンス図では、箱の下に縦の線が伸び、矢印はその間に引かれます。",
    "シーケンス図の最初の行に`[shape: pipe]`を付けると、お金の流れ図と同じ部品で描きます。この形では、`hold <持ち主>: <量> <トークン>`で、箱の下に残高を置けます。",
  ],
  en: [
    "Boxes line up in the order you declare them. In a sequence diagram each box gets a vertical line from left to right, and lines run between them.",
    "Adding `[shape: pipe]` to the first line of a sequence diagram draws the vertical lines as pipes and the boxes with the parts of the pipe diagram. In this look, a `hold <owner>: <amount> <token>` line puts the owner's balance under the box. A diagram without it keeps the current look.",
  ],
};
