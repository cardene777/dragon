import type { BlockUses } from "../../gallery";

export const uses: BlockUses = {
  "kind:parts": (v) => v.diagram.kind === "parts",
  "head:code": (v) => v.diagram.blocks.annotation !== undefined,
  "head:part": (v) => v.events.some((e) => e.type === "annotation"),
  "attr:part.icon": (v) => v.events.some((e) => e.type === "annotation" && e.icon !== undefined),
  "attr:part.color": (v) => v.events.some((e) => e.type === "annotation" && e.color !== undefined),
};
