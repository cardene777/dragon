/** 使い方の頁の「配管の図」の節の、呼び出しの種類の段落 (#3389) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "pipe",
  ja: [
    "呼び出しの行に`[call: delegate]`を付けると、相手の処理だけを借りる呼び出しになり、内側の`write`は呼び出した側の値を書き換えます。`[call: static]`は値を書き換えられない呼び出しです。内側に残高、値、イベントを変える行があるとエラーになります。",
  ],
  en: [
    "Add `[call: delegate]` to a call line for a call that borrows code. Its pipe is drawn as a double line, and a `write` inside it rewrites the caller's values. `[call: static]` is a call that cannot write. Its pipe is half as thick, and a line inside it that changes a balance, a value or an event stops.",
  ],
};
