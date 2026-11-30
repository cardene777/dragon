/** 見本帳の部品の頁で、状態の部品の語を使う見本を探す関数 (#3536)。鍵は記法の語で、部品の頁はこの順に語を並べる */
import type { BlockUses } from "../../gallery";

export const uses = {
  "head:shift": (v) => v.tryParts("shift").length > 0,
  /** from と into は shift の行に必ず書く */
  "attr:shift.from": (v) => v.tryParts("shift").length > 0,
  "attr:shift.into": (v) => v.tryParts("shift").length > 0,
} satisfies BlockUses;
