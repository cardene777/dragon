import type { BlockUses } from "../../gallery";

export const uses: BlockUses = {
  "kind:scale": (v) => v.diagram.kind === "scale",
  "head:range": (v) => v.diagram.blocks["value-scale"] !== undefined,
  "head:band": (v) => (v.diagram.blocks["value-scale"]?.bands.length ?? 0) > 0,
  "attr:band.color": (v) =>
    v.diagram.blocks["value-scale"]?.bands.some((band) => band.color !== undefined) ?? false,
  "head:set": (v) => v.events.some((e) => e.type === "scale-reading"),
};
