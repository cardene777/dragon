import type { Kind } from "../kind";
export const kind: Kind = {
  detail: { headings: "metric", targets: ["box"] },
  name: "stat",
  accepts: ["place", "attach-to-figure"],
  implicitStep: true,
  later: true,
};
