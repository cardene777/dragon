import type { Kind } from "../kind";

export const kind: Kind = {
  detail: { headings: "gridValues", targets: ["box"] },
  name: "table",
  accepts: ["arrange-columns", "attach-to-figure"],
  boxColors: "category",
  implicitStep: true,
  notation: { minColumns: 2 },
  later: true,
};
