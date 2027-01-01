import type { BlockUses } from "../../gallery";

export const uses: BlockUses = {
  "kind:sum": (v) => v.diagram.kind === "sum",
  "kind:stat": (v) => v.diagram.kind === "stat",
  "attr:metric.past": (v) =>
    v.events.some((e) => e.type === "numeric-tile" && e.past !== undefined),
  "head:term": (v) => v.diagram.kind === "sum" && v.events.some((e) => e.type === "numeric-tile"),
  "attr:term.op": (v) =>
    v.diagram.kind === "sum" &&
    v.events.some((e) => e.type === "numeric-tile" && e.op !== undefined),
  "attr:term.note": (v) =>
    v.diagram.kind === "sum" &&
    v.events.some((e) => e.type === "numeric-tile" && e.sub !== undefined),
  "attr:term.icon": (v) =>
    v.diagram.kind === "sum" &&
    v.events.some((e) => e.type === "numeric-tile" && e.icon !== undefined),
  "attr:term.color": (v) =>
    v.diagram.kind === "sum" &&
    v.events.some((e) => e.type === "numeric-tile" && e.color !== undefined),
  "head:metric": (v) =>
    v.diagram.kind === "stat" && v.events.some((e) => e.type === "numeric-tile"),
  "attr:metric.note": (v) =>
    v.diagram.kind === "stat" &&
    v.events.some((e) => e.type === "numeric-tile" && e.sub !== undefined),
  "attr:metric.icon": (v) =>
    v.diagram.kind === "stat" &&
    v.events.some((e) => e.type === "numeric-tile" && e.icon !== undefined),
  "attr:metric.color": (v) =>
    v.diagram.kind === "stat" &&
    v.events.some((e) => e.type === "numeric-tile" && e.color !== undefined),
};
