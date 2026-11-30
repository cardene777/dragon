/**
 * 木の部品のブロック (#3536)。
 *
 * 試す図の部品 (`only: try`)。最初の `step` より前の `hash <名札> [into: <記録の列>]` の行で、読み手が葉の中身を書き換える木の部品を宣言し、
 * 続く `node <親> of <子>, <子>` の行 (木の図と同じ親の行) で木を組む。親でない子が葉で、葉は同じ名札のチップ (`item`) の 2 つ目の欄の値を中身に持つ。
 * 葉の hash は中身の SHA-256、親の hash は子の hash をつないだ SHA-256 で、絵は木の図の箱と線と葉の下の名札の札で描く。
 * 入力の帯の `into` にこの部品を書くと、送ったチップの名前の葉の中身を 2 つ目の欄の値に書き換え、根の hash が最初の根の hash と食い違えば `into` の記録の列に記録を足す。
 * 試す図の `node` の行は木の部品の親なので、木の図の親のブロックより先にこのブロックが読む
 */
import type { Block } from "../block";

export const block: Block = {
  name: "hash",
  rank: 106,
  attach: { how: "place", only: "try" },
  words: { heads: ["hash"], attrs: { hash: ["into"] } },
  // 試す図の node の行は、木の部品の親
  lines: [{ heads: ["node"] }],
};
