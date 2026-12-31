import type { Kind } from "../kind";

export const kind: Kind = {
  detail: { headings: "connections", targets: ["box", "edge"], follow: "by-weight" },
  name: "net",
  accepts: ["place", "connect", "attach-to-figure"],
  boxColors: "category",
  implicitStep: true,
  notation: { placement: { ownLayout: true, groups: false }, selfEdges: false },
  later: true,
};
