import type { Block } from "../block";
import type { Color } from "../color/block";

export interface ValueScale {
  min: number;
  max: number;
  unit?: string;
  bands: ValueBand[];
}
export interface ValueBand {
  name: string;
  from: number;
  to: number;
  color?: Color;
}
export interface GaugeReading {
  type: "scale-reading";
  value: number;
}
export const block: Block = {
  name: "value-scale",
  rank: 151,
  attach: { how: "attach-to-figure", only: "scale" },
  always: true,
  words: { heads: ["range", "band"], attrs: { band: ["color"] } },
  lines: [{ heads: ["set"] }],
};
