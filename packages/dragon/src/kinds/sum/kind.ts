import type { Kind } from "../kind";
export const kind: Kind = {
  detail: { headings: "calculation", targets: ["box"] },
  name: "sum",
  accepts: ["place", "attach-to-figure"],
  implicitStep: true,
  later: true,
};
