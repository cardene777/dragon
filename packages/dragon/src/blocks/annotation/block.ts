import type { Block } from "../block";
import type { Color } from "../color/block";
export interface Annotation {
  type: "annotation";
  from: number;
  to: number;
  name: string;
  sub: string;
  color?: Color;
  icon?: string;
  main?: true;
}
export const block: Block = {
  name: "annotation",
  rank: 153,
  attach: { how: "place", only: "parts" },
  always: true,
  words: { heads: ["part"], attrs: { part: ["icon", "color"] } },
  lines: [{ heads: ["code"] }],
};
