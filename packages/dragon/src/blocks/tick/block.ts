/**
 * 時間軸の部品のブロック (#3536)。
 *
 * 試す図の部品 (`only: try`)。最初の `step` より前の
 * `tick <名札> [count: <目盛りの数>, unit: <目盛りの単位>, from: <最初の量>, gain: <1 目盛りで溜まる量>, most: <量の上限>, no: <エラーの名前>, into: <記録の列>]` の行で、
 * 目盛りの時間軸と量のゲージを持つ部品を宣言する。
 * 釦 (`press`) の `into` にこの部品を書き、`from` を書かない釦は、押すと `take` 目盛りだけ時刻を進め、進めた目盛りごとに `gain` だけ量が溜まる。
 * 入力の帯の `into` にこの部品を書くと、送ったチップの 2 つ目の欄の値を費用として今の量から引く。費用が今の量を超えるチップは量を変えず、
 * 今の目盛りと `no` のエラーの名前を持つ記録を `into` の記録の列に足す。絵は時間軸の図の目盛りと針と印と中身の帯の物差しで描く
 */
import type { Block } from "../block";

export const block: Block = {
  name: "tick",
  rank: 106,
  attach: { how: "place", only: "try" },
  words: { heads: ["tick"], attrs: { tick: ["count", "unit", "from", "gain", "most", "no", "into"] } },
};
