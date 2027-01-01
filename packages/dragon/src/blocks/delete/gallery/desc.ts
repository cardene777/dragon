/** 見本帳の部品の頁の、枝を消す部品の説明 (#3632)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "Gitのブランチを消します。どのブランチからもたどれなくなったコミットは、点線の丸になります。",
  en: "Git graphs only. Write delete <branch> in a step to delete that branch. From that step on its ref is gone, and a commit that no branch can reach any more turns into a dotted circle. The branch HEAD points at cannot be deleted.",
};
