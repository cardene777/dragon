/** 使い方の頁の「枝分かれの図」の節の、枝を切る行と札を動かす線の段落 (#3347) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "git",
  ja: ["`<ブランチ> from <commit>`で、そのコミットからブランチを切ります。`<ブランチ> -> <commit>`と`HEAD -> <commit>`は、コミットを作らずにブランチか`HEAD`の位置を動かします。`HEAD`をコミットへ動かすと、ブランチから離れた状態になります。どのブランチからもたどれなくなったコミットは、点線の丸になります。"],
  en: ["`<branch> from <commit>` cuts a branch at that commit. `<ref> -> <commit>` moves a branch ref or `HEAD` without making a commit, and moving `HEAD` detaches it from its branch. A commit that no ref can reach any more (C in the example) turns into a dotted circle."],
};
