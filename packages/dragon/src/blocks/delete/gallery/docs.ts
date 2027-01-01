/** 使い方の頁の「枝分かれの図」の節の、枝を消す行の段落 (#3632) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "git",
  ja: [
    "`delete <ブランチ>`でブランチを消します。それ以降のステップでは、ブランチの名前が消え、どのブランチからもたどれなくなったコミットは点線の丸になります。`HEAD`が指しているブランチは消せません。先に`HEAD`を別のコミットかブランチへ動かしてください。消したブランチにコミットは積めません。",
  ],
  en: [
    "`delete <branch>` deletes a branch. From that step on its ref is gone, and a commit that no branch can reach any more turns into a dotted circle. The branch's lane stays. The branch `HEAD` points at cannot be deleted, so first detach `HEAD` with `HEAD -> <commit>` and move the ref of a branch you keep to that commit, which puts `HEAD` back on that branch. No commit can be added to a deleted branch.",
  ],
};
