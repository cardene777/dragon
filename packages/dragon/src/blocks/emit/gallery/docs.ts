/** 使い方の頁の「配管の図」の節の、イベントの段落 (#3389) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "pipe",
  ja: [
    "`emit <人や仕組み>: <イベントの名前>(<引数>, ...)`はイベントです。イベントの名前は後のステップにも残り、引数は出したステップでだけ表示します。",
  ],
  en: [
    "`emit <who>: <name>(<args>, ...)` is an event. It stacks a `<party name>.<name>` card at the top of the figure and shows the arguments only in that step.",
  ],
};
