/** 使い方の頁の「配管の図」の節の、取り消しの段落 (#3389) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "pipe",
  ja: [
    "`revert <人や仕組み>: <理由>`は、いちばん内側の呼び出しを失敗させ、その中で行った変更を元に戻します。呼び出した側は、続けて次の行を書けます。",
    "失敗した箱には×の印と理由が付きます。理由を省くと、取り消したことだけを表示します。内側の失敗が外側まで続く時は、最初に失敗した箱にだけ理由が付きます。その箱に失敗した`check`がある時は、確かめた式を理由として表示します。",
  ],
  en: [
    "`revert <who>: <reason>` makes the innermost call fail and undoes only the changes inside it, marked as undone. The caller can go on with the next line.",
    "A rose tag with a cross and the reason shows by the failing box during the failing step. A `revert <who>` with no reason writes the undone word on the tag. When calls fail one after another from the inside out in the same step, only the box where the failure started gets the tag, and it gets none when that box wrote a failing `check`, since the gauge's cross and formula already mark it.",
  ],
};
