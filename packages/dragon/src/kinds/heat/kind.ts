import type { Kind } from "../kind";
export const kind: Kind = {
  detail: { headings: "density", targets: ["box"] },
  name: "heat",
  accepts: ["arrange-columns", "attach-to-figure"],
  implicitStep: true,
  later: true,
};
