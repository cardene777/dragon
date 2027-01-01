import type { BlockUses } from "../../gallery";

export const uses: BlockUses = {
  "kind:compare": (v) => v.diagram.kind === "compare",
  "kind:table": (v) => v.diagram.kind === "table",
  "head:column": (v) => (v.diagram.blocks.comparison?.length ?? 0) > 0,
  "head:row": (v) => v.events.some((e) => e.type === "grid-row"),
  "attr:column.note": (v) =>
    v.diagram.blocks.comparison?.some((column) => column.sub !== undefined) ?? false,
  "attr:column.color": (v) =>
    v.diagram.blocks.comparison?.some((column) => column.color !== undefined) ?? false,
  "attr:column.icon": (v) =>
    v.diagram.blocks.comparison?.some((column) => column.icon !== undefined) ?? false,
};
