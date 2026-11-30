/** 見本帳の部品の頁で、木の部品の語を使う見本を探す関数 (#3536)。鍵は記法の語で、部品の頁はこの順に語を並べる */
import type { BlockUses } from "../../gallery";

export const uses = {
  "head:hash": (v) => v.tryParts("hash").length > 0,
  /** into は hash の行に必ず書く */
  "attr:hash.into": (v) => v.tryParts("hash").length > 0,
} satisfies BlockUses;
