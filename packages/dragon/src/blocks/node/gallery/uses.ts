/** 見本帳の部品の頁で、組んだ親の語を使う見本を探す関数 (#3350)。鍵は記法の語で、部品の頁はこの順に語を並べる */
import type { BlockUses } from "../../gallery";

export const uses = {
  "attr:node.icon": (v) => v.events.some((e) => e.type === "node" && e.icon !== undefined),
  "attr:node.main": (v) => v.events.some((e) => e.type === "node" && e.main === true),
  "attr:node.note": (v) => v.events.some((e) => e.type === "node" && e.note !== undefined),
  "attr:node.color": (v) => v.events.some((e) => e.type === "node" && e.color !== undefined),
  "head:node": (v) => v.events.some((e) => e.type === "node"),
  "attr:node.hash": (v) => v.events.some((e) => e.type === "node" && e.hash !== undefined),
} satisfies BlockUses;
