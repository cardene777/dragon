/** Purchase inputs have their own view; routes use the shared edge pipeline. */
import type { Kind } from "../kind";

export const CHECKOUT_HEADING_ATTRS = ["version", "note", "shape"] as const;

export const kind: Kind = {
  name: "checkout",
  namedHeading: CHECKOUT_HEADING_ATTRS,
  accepts: [],
  fields: "party product delivery option budget total approval payment order scenario flow"
    .split(" ")
    .map((name) => `purchase-${name}`),
  operationPresentation: true,
  legacyStillExport: true,
  detail: { headings: "purchase", targets: ["box", "edge"] },
  later: true,
};
