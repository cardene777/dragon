/** 見本帳の部品の頁の、チェーンの説明 (#3337、#3348、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "ブロックチェーンのように、ブロックを順につなぎます。中身を書き換えると、次のブロックとのつながりが切れる様子を試せます。",
  en: "Try diagrams only. Write chain <id> [edit: <field>] before the first step to draw a chain of blocks. Each block holds the previous block's hash as prev, so changing what is inside changes the hash and breaks the link. With edit, the reader can change that field of a chip inside a block.",
};
