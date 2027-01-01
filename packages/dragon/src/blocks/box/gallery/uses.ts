/** 見本帳の部品の頁で、箱の語を使う見本を探す関数 (#3350)。鍵は記法の語で、部品の頁はこの順に語を並べる */
import type { BlockUses } from "../../gallery";

export const uses = {
  "kind:layers": (v) => v.diagram.kind === "layers",
  "kind:nest": (v) => v.diagram.kind === "nest",
  "attr:box.in": (v) => v.diagram.blocks.box?.some((b) => b.parent !== undefined) ?? false,
  "attr:box.amount": (v) => v.diagram.blocks.box?.some((b) => b.amount !== undefined) ?? false,
  "attr:box.fill": (v) => v.diagram.blocks.box?.some((b) => b.fill !== undefined) ?? false,
  "attr:box.pattern": (v) => v.diagram.blocks.box?.some((b) => b.pattern !== undefined) ?? false,
  "attr:box.border": (v) => v.diagram.blocks.box?.some((b) => b.border !== undefined) ?? false,
  "head:box": (v) => (v.diagram.blocks.box ?? []).length > 0,
} satisfies BlockUses;
