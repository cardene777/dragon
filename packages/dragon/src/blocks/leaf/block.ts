/**
 * 葉のブロック (#3233、#3348)。
 *
 * 木の図の部品 (`only: tree`)。段の中の `leaf <名札> [hash: <hash>]` の行で、その段に葉の箱を出す。
 * `hash` を書くと箱に値を出し、名札を葉の下の札に出す。葉は書いた順に左から並ぶ。
 * 木の図に葉が 1 つも無い誤りは、全ての行を読んだ後に、このブロックの読み方 (`read.ts`) の `finish` が確かめる。
 */
import type { Block } from "../block";
import type { Color } from "../color/block";

export interface TreeLeaf {
  name?: string;
  type: "leaf";
  id: string;
  hash?: string;
  icon?: string;
  main?: true;
  /** 名前の下に書く短い説明 */
  note?: string;
  /** この箱と、下の箱と線の色 */
  color?: Color;
}

export const block: Block = {
  name: "leaf",
  rank: 97,
  attach: { how: "place", only: "tree" },
  words: { heads: ["leaf"], attrs: { leaf: ["hash", "icon", "main", "note", "color"] } },
  // 木の図に葉が要る決まりと、線の端に木の箱を書ける決まりを持つ
  always: true,
};
