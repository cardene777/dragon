import type { Kind } from "../kind";

export const kind: Kind = {
  detail: { headings: "ranges", targets: ["box"] },
  name: "nest",
  accepts: ["place", "attach-to-figure"],
  boxColors: "category",
  implicitStep: true,
  notation: { nestedBoxes: true },
  later: true,
};
