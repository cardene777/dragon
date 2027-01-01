/**
 * 部品の対応の図 (`pairs`、#4178) の定義。
 * 2 つの仕組みの部品を左右の列に並べ、同じ役の部品を 1 組ずつ結び、最後に違う所を並べる。列と部品は種類の読み方 (`pairs/read.ts`) が読むので、
 * ブロックの付け方を受け付けない。見本帳を開いた時に読まない図の種類なので、並べ方 (`layout.ts`) を読まずに後から読むと名乗る
 */
import type { Kind } from "../kind";

export const PAIR_DECLARATIONS = ["side", "part"] as const;
export const PAIR_ACTIONS = ["pair", "example", "differ"] as const;

export const kind: Kind = {
  detail: { headings: "equivalence", targets: ["box"] },
  name: "pairs",
  boxColors: "category",
  boxFocus: "none",
  accepts: [],
  // 種類の読み方が読む宣言の行。軽い入口は記法を読む前に、この種類の部品を読む
  fields: ["pairs-side", "pairs-part"],
  later: true,
};
