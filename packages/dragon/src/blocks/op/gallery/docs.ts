/** 使い方の頁の「線」の節の、線を起こした操作の番号の段落 (#3720) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "edges",
  ja: [
    "シーケンス図の矢印に`[op: <番号>]`を付けると、どの操作で起きたかを記録できます。描いた矢印は`data-op`にステップと番号を持つので、ログやコードの行と結び付けられます。シーケンス図以外では使えません。",
  ],
  en: [
    "Adding `[op: <number>]` to a line of a sequence diagram gives the line the number of the operation that raised it. The drawn line carries the step and the number in `data-op`, and the page that shows the diagram uses it to link the line to a record or a line of code. Lines of other kinds of diagrams cannot take it.",
  ],
};
