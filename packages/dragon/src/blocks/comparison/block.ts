import type { Block } from "../block";
import type { Color } from "../color/block";

export interface GridColumn {
  id: string;
  name: string;
  color?: Color;
  icon?: string;
  sub?: string;
  main?: true;
}

export interface GridRow {
  type: "grid-row";
  name: string;
  cells: string[];
}

export const block: Block = {
  name: "comparison",
  rank: 147,
  attach: { how: "arrange-columns", only:"table", also:["compare"] },
  words: { heads: ["column"], attrs: { column: ["note","color","icon"] } },
  always: true,
  lines: [{ heads: ["row"] }],
};
