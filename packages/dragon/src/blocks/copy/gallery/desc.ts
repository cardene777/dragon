/** 見本帳の部品の頁の、当て直しの説明 (#3347、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "リベースなどで、元のコミットと同じ変更を別の場所に作り直したコミットです。元のコミットと点線で結びます。",
  en: "Git graphs only. Add copy <commit> after on <branch> to replay the same change as that commit, joined to it by a dotted line. Use it for commits a rebase rewrites; branch refs do not move.",
};
