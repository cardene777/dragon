/** 見本帳の部品の頁の、commit の説明 (#3347、#3531)。部品の頁だけが読み、見本帳が最初に読む塊に入れない */
import type { BlockDesc } from "../../gallery";

export const desc: BlockDesc = {
  ja: "Gitのコミットです。ブランチの先に積み、ハッシュと短い説明を添えられます。",
  en: "Git graphs only. commit <id> on <branch> adds a commit to the branch, with its hash and a short note beside the circle. The branch's ref, and HEAD when it points at that branch, move to the new commit.",
};
