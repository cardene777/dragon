/** 使い方の頁の「配管の図」の節の、呼び出しの管の段落 (#3389) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "pipe",
  ja: [
    "`<呼び出す側> -> <呼び出される側>: <文字>`は呼び出しです。`return <戻る側>: <値>`で、いちばん内側の呼び出しを終え、値を返します。別の名前を書くとエラーになります。一番外側の呼び出しが戻ると、それまでの変更が確定します。",
  ],
  en: [
    "`<caller> -> <callee>: <text>` is a call. It opens a call pipe that runs above the name cards, one level lower for each deeper call. `return <returner>: <value>` closes the innermost open call and shows the returned value on the pipe. A line that names anyone else stops at that name. When the outermost call returns, every pending change turns final green.",
  ],
};
