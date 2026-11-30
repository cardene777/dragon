/** 見本帳の部品の頁の、木の部品の説明 (#3536)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "試す図だけの部品。hash <名札> [into: <記録の列>] と書き、続く node <親> of <子>, <子> の行で木を組む。親でない子が葉で、葉と同じ名札の item の 2 つ目の欄の値が葉の中身になる。入力の帯の into に名札を書くと、送ったチップの名前の葉の中身を書き換え、葉から根までの hash を出し直す。根の hash が最初の根の hash と食い違うと、into の記録の列に記録を足す。",
  en: "Try diagrams only. Write hash <id> [into: <log>] and build the tree with node <parent> of <child>, <child> lines after it. A child that is no parent is a leaf, and the second field of the item with the leaf's id is its contents. Name it in the input strip's into, and a sent chip rewrites the contents of the leaf it names and recomputes the hashes from that leaf up to the root. When the root hash no longer matches the first root hash, a record is added to the into log.",
};
