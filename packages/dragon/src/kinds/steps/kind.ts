import type { Kind } from "../kind";

export const kind: Kind = {
  name: "steps",
  detail: { resultsOnArrival: true, headings: "procedures", targets: ["box", "edge", "group"], follow: "incoming-first" },
  accepts: ["place", "connect", "attach-to-figure"],
  boxColors: "status",
  implicitStep: true,
  later: true,
};
