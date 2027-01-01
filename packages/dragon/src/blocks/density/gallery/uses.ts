import type { BlockUses } from "../../gallery";

export const uses: BlockUses = {
  "kind:heat": (v) => v.diagram.kind === "heat",
  "head:column": (v) => v.diagram.blocks.density?.some((axis) => axis.side === "column") ?? false,
  "head:row": (v) => v.diagram.blocks.density?.some((axis) => axis.side === "row") ?? false,
  "head:set": (v) => v.events.some((e) => e.type === "density-value"),
};
