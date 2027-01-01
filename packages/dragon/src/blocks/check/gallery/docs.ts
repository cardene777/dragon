/** 使い方の頁の「配管の図」の節の、確認の段落 (#3389) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "pipe",
  ja: [
    "`check <人や仕組み>: <左> <比較> <右>`は確認です。比較には`>=`、`<=`、`==`、`!=`、`>`、`<`を使えます。両側が数ならdragonが計算し、数でない時は`[fail]`を付けた時だけ不合格になります。",
  ],
  en: [
    "`check <who>: <left> <op> <right>` is a check. It shows a gauge under the checker in that step, then leaves a mark on the name card and at the top of the figure. The op is `>=`, `<=`, `==`, `!=`, `>` or `<`. dragon compares numbers itself, and a check of anything else fails only when `[fail]` is written.",
  ],
};
