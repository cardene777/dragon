import type { BlockRule } from "../../gallery";

export const rule: BlockRule = [
  {
    part: "目盛りの範囲",
    rule: "最初の段より前に、下限と上限を1組だけ書く。上限は下限より大きくする。",
    name: "`range`",
  },
  {
    part: "目盛りの帯",
    rule: "範囲の中に、始点より終点が大きい帯を1つ以上書く。帯の端は接してよいが、区間を重ねない。",
    name: "`band`",
  },
  {
    part: "今の値",
    rule: "下限から上限までの値を指定する。下限と上限も指定できる。",
    name: "`set now`",
  },
];
