import type { BlockRule } from "../../gallery";

export const rule: BlockRule = [
  {
    part: "混み具合の列と行",
    rule: "最初の段より前に、列と行を1つ以上ずつ宣言する。列の中と行の中では、それぞれ異なる名札を使う。",
    name: "`column`、`row`",
  },
  {
    part: "升の値",
    rule: "宣言した行と列をピリオドでつなぎ、0以上の数を書く。",
    name: "`set`",
  },
];
