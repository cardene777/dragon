import type { Kind } from "../kind";

export const kind: Kind = {
  detail: { headings: "pairing", targets: ["box", "edge"], follow: "together" },
  name: "match",
  accepts: ["place", "connect", "attach-to-figure"],
  boxColors: "category",
  implicitStep: true,
  notation: { groups: 2, acrossGroups: true },
  later: true,
};
