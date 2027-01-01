import type { Block } from "../block";
export interface DensityAxis {
  side: "column" | "row";
  id: string;
  name: string;
}
export interface DensityValue {
  type: "density-value";
  row: string;
  column: string;
  value: number;
}
export const block: Block = {
  name: "density",
  rank: 152,
  attach: { how: "arrange-columns", only: "heat" },
  always: true,
  words: {},
  lines: [{ heads: ["column", "row", "set"] }],
};
