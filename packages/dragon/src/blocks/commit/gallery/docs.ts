/** 使い方の頁の「枝分かれの図」の節の、commit を積む行と、当て直しと merge commit の語の段落 (#3347) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "git",
  ja: ["ステップの中に`commit <ID> on <ブランチ>`と書くと、ブランチの先にコミットを積みます。`[hash: <hash>, note: <説明>]`で、ハッシュと短い説明を添えられます。`copy <元のcommit>`を付けると、元のコミットを当て直したものになります。`merge <ブランチ>`を付けると、そのブランチを取り込むマージコミットになります。"],
  en: ["Inside a step, `commit <id> on <branch>` adds a commit at the tip of the branch, and `[hash: <hash>, note: <note>]` puts a hash and a short note beside the circle. Add `copy <source>` for a replayed copy of another commit, or `merge <branch>` for a merge commit whose parents include the tip of that branch."],
};
