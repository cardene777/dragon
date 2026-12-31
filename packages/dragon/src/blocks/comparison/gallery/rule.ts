import type { BlockRule } from "../../gallery";

export const rule: BlockRule = [
  {
    part: "比較の列",
    rule: "最初の段より前に、異なる名札で列を宣言する。前と後の図は2列、比べる表は2列以上。",
    name: "`column`",
  },
  {
    part: "比較の行",
    rule: "行の名前の後に、宣言した列の順で値を1つずつ書く。値はコンマで区切り、コンマを含む値は二重引用符で囲む。",
    name: "`row`",
  },
];
