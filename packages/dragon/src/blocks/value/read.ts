/**
 * `value` のブロックの読み方 (#3389)。印は配管の図の呼び出しの行の属性で、行を読んで書き戻すのは呼び出しの管のブロック (`return/read.ts`)。
 * 印の誤りの文も、配管の図なら必ず読む呼び出しの管のブロックが持つ
 */
import { type BlockReading, none } from "../block";

export const reading: BlockReading = {
  read: none("value の印は呼び出しの行の設定で、呼び出しの管のブロックが呼び出しの行と一緒に読む"),
  print: none("value の印は呼び出しの管のブロックが呼び出しの行の設定として書き戻す"),
  messages: none("value の印のエラーの文は、お金の流れ図なら必ず読む呼び出しの管のブロックが持つ"),
};
