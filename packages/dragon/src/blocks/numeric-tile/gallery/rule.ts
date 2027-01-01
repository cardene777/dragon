import type { BlockRule } from "../../gallery";

export const rule: BlockRule = [
  {
    part: "計算の項と大きい数字",
    rule: "名札と名前の後にコロンを書き、数か符号付きの数で始まる値を続ける。値の後ろに単位を添えられる。",
    name: "`term`、`metric`",
  },
  {
    part: "計算の記号",
    rule: "項の前に出す記号は +、-、−、=、×、÷ から選ぶ。答えの値も記法に書く。",
    name: "`term` の `op`",
  },
];
