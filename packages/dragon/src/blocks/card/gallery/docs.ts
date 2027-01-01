/** 使い方の頁の「持ち主ごとのカードの図」の節の、列とカードと段の中の行の段落 (#3846) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "cards",
  ja: [
    "だれがどのカードを持つかを見せるには、最初の行を`cards <タイトル>`にします。持ち主は`box <ID> as <名前>`で宣言し、書いた順に左から並びます。`[mark: <言葉>]`で、その持ち主のカードに付ける印の言葉を決められます。",
    "カードは`item <ID> as <名前> in <持ち主>, <持ち主> [amount: <量>]`で置きます。`in`に複数の持ち主を書くと、それぞれに1枚ずつ置かれます。量は`1000 USDC`のように数と単位で書きます。`[total: none]`を付けたカードの量は、合計に含めません。`[mark: <持ち主>]`は印を付ける持ち主を選ぶ設定で、複数書けます。",
    "最初の`step`より前に書いたカードは、始めから表示されます。ステップの中の`item`は新しいカードになり、すでにあるカードを`item <ID> in <持ち主>`と書くと、その持ち主へ移ります。`delete <カード>`は使い終わったカードを消し線で残します。`refuse <カードか持ち主>: <理由>`は、断られたことと理由を表示します。`<持ち主> -> <カード>: <名前>`は、持ち主がカードを使う動きです。",
    "持ち主ごとの合計を、単位ごとに下へ表示します。消したカードと`[total: none]`のカードは含めません。合計が変わったステップでは、前の量も消し線で示します。合計するカードがない図には表示しません。",
  ],
  en: [
    "To show who holds which card, step by step, start the first line with `cards <title>`. Declare the owner columns with `box <id> as <name>` lines. They sit from left to right in the order written. A column's `[mark: <word>]` is the mark word shown in that column.",
    "Put a card down with `item <id> as <name> in <column>, <column> [amount: <amount>]`. Every column in `in` gets its own copy, and each column stacks its cards from the top in the order made. Write an amount as a number and a unit, like `1000 USDC`. A `[total: none]` card shows its amount but stays out of the column total. `[mark: <column>]` picks a column to show the mark in, and can be repeated.",
    "Cards written before the first `step` are there from the start. An `item` line in a step makes a card in that step, and `item <id> in <column>` on an existing card moves it to that column. `delete <card>` strikes the card through and keeps it. `refuse <card or column>: <reason>` shows a refused panel with the reason and changes nothing. A `<column> -> <card>: <name>` line is a call from the column head to the card.",
    "The band under the columns shows each column's total, unit by unit. Deleted cards and `[total: none]` cards are not added, and a total that changed in a step keeps its old amount struck through. A diagram with no card that adds to a total draws no band.",
  ],
};
