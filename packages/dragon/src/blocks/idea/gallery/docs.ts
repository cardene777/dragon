/** 使い方の頁の「考えを広げる地図」の節の、考えの段落 (#3619) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "mind",
  ja: [
    "1つのテーマから考えを広げるには、最初の行を`mind <タイトル>`にします。考えは、ステップの中に`idea <ID> as <名前> of <親>`と書きます。`of`のない`idea`が中心のテーマで、1つの図に1つだけ置きます。親には、先に書いた考えを指定します。テーマ、枝、葉の3階層まで書けます。",
    "中心から出る枝は、書いた順に左上、右上、右下、左下へ伸びます。`[color: <色>]`は、その枝の線と先の考えにも引き継がれます。省くと、書いた順に色が付きます。`as <名前>`を省くと、IDがそのまま名前になります。単語の`of`を含む名前は`\"`で囲みます。箱、矢印、`strip`の行は書けません。",
  ],
  en: [
    "To grow ideas out of one title into branches and leaves, start the first line with `mind <title>`. Write each idea inside a step as `idea <id> as <name> of <parent>`; the idea comes into full colour in that step and a branch line grows from its parent. The `idea` without `of` is the centre, and a map has exactly one. A parent must be an idea written earlier, and ideas go three levels deep: the centre, branches and leaves.",
    "The branches of the centre split left and right and curve out four ways, top left, top right, bottom right and bottom left in written order, and the leaves of a branch stack outside it. A `[color: <color>]` on a branch carries over to its line and the frames of its leaves, and branches without a color get one in written order. Leave out `as <name>` and the id becomes the name; quote a name that contains the word `of` with `\"`. Box, line and strip lines are not allowed.",
  ],
};
