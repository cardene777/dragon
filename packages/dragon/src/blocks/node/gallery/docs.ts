/** 使い方の頁の「木の図」の節の、親を組む行の段落 (#3348) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "tree",
  ja: ["`node <ID> of <子>, <子> [hash: <値>]`が親で、`of`の後ろに子を並べます。親は子の上に置かれ、線で結ばれます。どの親にも入らない箱が根になります。根は1つだけにします。"],
  en: [
    "`node <id> of <child>, <child> [hash: <value>]` is a parent, and the children to join follow `of`. A parent sits above the middle of its children, and tree lines join them. The box that no parent takes is the root and sits at the top in the middle. Keep to one root.",
  ],
};
