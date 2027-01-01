/** 使い方の頁の「配管の図」の節の、値の札の段落 (#3389) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "pipe",
  ja: [
    "`write <仕組み>: <名前> <値>`は、値を書き換え、前の値を消し線で残します。どの仕組みの値かは、開いている呼び出しから決まります。`[call: delegate]`の中では、呼び出した側の値を書き換えます。",
  ],
  en: [
    "`write <writer>: <name> <value>` rewrites a value card and keeps the old value struck through. The owner of the card follows the open calls, so inside a call that borrows code the caller's card is rewritten.",
  ],
};
