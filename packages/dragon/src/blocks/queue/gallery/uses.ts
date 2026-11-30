/** 見本帳の部品の頁で、待ち行列の語を使う見本を探す関数 (#3350)。鍵は記法の語で、部品の頁はこの順に語を並べる */
import type { BlockUses } from "../../gallery";

export const uses = {
  "head:queue": (v) => v.tryParts("queue").length > 0,
  "attr:queue.order": (v) => v.tryParts("queue").some((p) => p.order !== undefined),
  /** 入れてよいチップの名前 (#3453) */
  "attr:queue.accept": (v) => v.tryParts("queue").some((p) => p.accept !== undefined),
  /** 入るチップの件数の上限と箱の高さ (#3536) */
  "attr:queue.most": (v) => v.tryParts("queue").some((p) => p.most !== undefined),
} satisfies BlockUses;
