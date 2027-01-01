/** 見本帳の部品の頁で、葉と札の語を使う見本を探す関数 (#3350)。鍵は記法の語で、部品の頁はこの順に語を並べる */
import type { BlockUses } from "../../gallery";

export const uses = {
  "attr:leaf.icon": (v) => v.events.some((e) => e.type === "leaf" && e.icon !== undefined),
  "attr:leaf.main": (v) => v.events.some((e) => e.type === "leaf" && e.main === true),
  "attr:leaf.note": (v) => v.events.some((e) => e.type === "leaf" && e.note !== undefined),
  "attr:leaf.color": (v) => v.events.some((e) => e.type === "leaf" && e.color !== undefined),
  "kind:tree": (v) => v.diagram.kind === "tree",
  "head:leaf": (v) => v.events.some((e) => e.type === "leaf"),
  "attr:leaf.hash": (v) => v.events.some((e) => e.type === "leaf" && e.hash !== undefined),
} satisfies BlockUses;
