/**
 * 物の集まりの図 (`stock`、#4178) の定義。
 * 中身を書き換えない物の集まりと、物を使い切って新しい物を作る出来事を描く。入れ物と物と出来事と規則と順番の帯と表は種類の読み方 (`stock/read.ts`) が読むので、
 * ブロックの付け方を受け付けない。見本帳を開いた時に読まない図の種類なので、並べ方 (`layout.ts`) を読まずに後から読むと名乗る
 */
import type { Kind } from "../kind";

export const STOCK_DECLARATIONS = [
  "queue",
  "table",
  "row",
  "pool",
  "rule",
  "item",
  "event",
] as const;
export const STOCK_ACTIONS = [
  "input",
  "point",
  "unlock",
  "use",
  "make",
  "check",
  "fail",
  "refuse",
  "line",
  "pick",
  "diff",
  "set",
  "note",
] as const;

export const kind: Kind = {
  name: "stock",
  accepts: [],
  // 種類の読み方が読む宣言の行。軽い入口は記法を読む前に、この種類の部品を読む
  fields: ["stock-pool", "stock-item", "stock-event"],
  operationPresentation: true,
  detail: { headings: "stockroom", targets: ["box", "edge"] },
  later: true,
};
