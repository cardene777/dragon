import type { Kind } from "../kind";
export const kind: Kind = {
  detail: { headings: "annotations", targets: ["box", "edge"] },
  name: "parts",
  accepts: ["place", "attach-to-figure"],
  implicitStep: true,
  later: true,
};
