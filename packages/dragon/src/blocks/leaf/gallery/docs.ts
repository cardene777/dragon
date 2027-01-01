/** 使い方の頁の「木の図」の節の、木の図の始め方と葉の段落 (#3348) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "tree",
  ja: [
    "下の値を順にまとめ、1つの根にするツリーを見せるには、最初の行を`tree <タイトル>`にします。`leaf <ID> [hash: <値>]`がいちばん下の箱で、書いた順に左から並びます。`hash`を書くと、箱の中に値を、下にIDを表示します。箱は、書いたステップで表示されます。",
  ],
  en: [
    "To follow, step by step, how the values of leaves fold up through parents into one root, start the first line with `tree <title>`. Leaves and parents are written inside steps, and each box appears in the step that writes it. `leaf <id> [hash: <value>]` is a leaf, and leaves line up from the left in written order. With `hash`, the box shows the value and the id moves to a card below the leaf.",
  ],
};
