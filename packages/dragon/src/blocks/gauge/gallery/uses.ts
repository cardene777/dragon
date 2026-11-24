/** 見本帳の部品の頁で、量の目盛りの語を使う見本を探す関数 (#3880)。鍵は記法の語で、部品の頁はこの順に語を並べる */
import type { BlockUses } from "../../gallery";

export const uses = {
  "head:gauge": (v) => (v.diagram.blocks.gauge ?? []).length > 0,
  "attr:gauge.on": (v) => (v.diagram.blocks.gauge ?? []).some((g) => g.on !== undefined),
  "attr:gauge.limit": (v) => (v.diagram.blocks.gauge ?? []).some((g) => g.limit !== undefined),
  "attr:gauge.unit": (v) => (v.diagram.blocks.gauge ?? []).some((g) => g.unit !== undefined),
  "attr:gauge.over": (v) => (v.diagram.blocks.gauge ?? []).some((g) => g.over !== undefined),
} satisfies BlockUses;
