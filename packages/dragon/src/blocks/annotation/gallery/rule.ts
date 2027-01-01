import type { BlockRule } from "../../gallery";

export const rule: BlockRule = [
  {
    part: "部分に分ける番号や文",
    rule: "最初の段より前に、空でない番号か文を1つ書く。",
    name: "`code`",
  },
  {
    part: "部分の説明",
    rule: "文字を1から数え、範囲の最初と最後を含める。範囲は番号や文の中に収め、各部分に名前と説明を書く。",
    name: "`part`",
  },
];
