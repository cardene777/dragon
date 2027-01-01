/** 見本帳の部品のページで、絵の語を使う見本を探す関数 (#3350)。鍵は記法の語で、部品のページはこの順に語を並べる */
import type { BlockUses } from "../../gallery";

export const uses = {
  "attr:box.icon": (v) => (v.diagram.blocks.box ?? []).some((b) => b.icon !== undefined),
} satisfies BlockUses;
