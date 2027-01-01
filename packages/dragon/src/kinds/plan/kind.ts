import type { Kind } from "../kind";
export const kind: Kind = {
  detail: { headings: "schedule", targets: ["box"] },
  name: "plan",
  accepts: ["place", "attach-to-figure"],
  implicitStep: true,
  later: true,
  notation: { calendar: true },
};
