import type { Block } from "../block";
import type { Color } from "../color/block";

export interface NumericTile {
  type: "numeric-tile";
  id: string;
  name: string;
  value: string;
  sub?: string;
  /** これまでの数。古い順に書き、最後が今の数 */
  past?: number[];
  op?: "+" | "-" | "−" | "=" | "×" | "÷";
  icon?: string;
  color?: Color;
  main?: true;
}
export const block:Block={
  name:"numeric-tile",rank:150,attach:{how:"place",only:"sum",also:["stat"]},
  words:{heads:["term","metric"],attrs:{term:["op","note","icon","color"],metric:["note","past","icon","color"]}},
};
