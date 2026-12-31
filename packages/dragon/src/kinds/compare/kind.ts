import type { Kind } from "../kind";

export const kind: Kind = {
  detail: { headings: "beforeAfter", targets: ["box"] },
  name: "compare",
  accepts: ["arrange-columns", "attach-to-figure"],
  boxColors: "category",
  implicitStep: true,
  notation: { minColumns: 2, maxColumns: 2, shapes: ["side"] },
  later: true,
};
