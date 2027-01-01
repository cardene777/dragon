/** 使い方の頁の「配管の図」の節の、槽の段落 (#3389) */
import type { BlockDocs } from "../../gallery";

export const docs: BlockDocs = {
  section: "pipe",
  ja: [
    "お金やトークンの動きをステップごとに追うには、最初の行を`pipe <タイトル>`にします。Solidityの関数を呼んだ時に、中で何が起きるかを説明するのにも向いています。登場する人や仕組みは`box`で宣言します。最初の`step`より前に、残高を`hold <持ち主>: <量> <トークン>, <量> <トークン>`で、残高以外の値を`hold <仕組み>: <名前> <値>`で書きます。トークンは、`box usdc as USDC`のように宣言した名前で書きます。ETHは宣言せずに使えます。量と見分けにくい名前と、`[`を含む名前は`\"`で囲みます。",
    "ステップの中の`move <トークン>: <量> <送り手> -> <受け手>`で、残高が移ります。持っている量より多く移そうとすると、エラーになります。最初の`step`より前の`layout <形>`で、配置を選べます。`top`と`bottom`はトークンを人の上か下に置き、`ledger`、`mesh`、`bus`は残高をトークンごとに並べます。`auto`は、線の交わりが最も少ない配置を選びます。`layout`の後の`route <人> -> <仕組み>`は、`top`と`bottom`で呼び出しの線を通す組を指定します。",
    "`mint <トークン>: <量> -> <受け手>`は受け手の残高を増やし、`burn <トークン>: <量> <持ち主>`は持ち主の残高を減らします。NFTとERC-1155では、`#`の後ろに番号、前に数を書きます (`move art: #1 alice -> bob`、`move items: 2 #1 alice -> bob`)。数を省くと1つになります。番号付きの残高も、`hold alice: #1 ART`のように書けます。",
  ],
  en: [
    "To follow, step by step, what happens inside a call to a Solidity function, start the first line with `pipe <title>`. Declare parties with `box`; their kind (sender, contract, token contract, account) is not written but derived from the lines. Before the first step, `hold <owner>: <amount> <token>, <amount> <token>` declares balances and `hold <contract>: <name> <value>` declares a value that is not a balance. A token is written as the name of a declared party, as in `box usdc as USDC`, and ETH needs no declaration. Quote a name that reads as an amount or holds `[`.",
    "In a step, `move <token contract>: <amount> <from> -> <to>` moves a balance through the token's pipe. Tank levels are true to scale per token, and the moved amount stays hatched as pending until the outermost call returns. A line that moves more than the sender holds stops at that amount. A `layout <shape>` line before the first step puts token boxes above (`top`) or below (`bottom`) the row of people, or lines tanks up in a row per token (`ledger`, `mesh`, `bus`); `auto` tries `top`, `bottom` and the box orders and picks the one with the fewest crossing lines. A `route <person> -> <contract>` line after the `layout` line passes one call path that `top` and `bottom` keep open; without them only the calls from people that appear in the steps are kept open.",
    "`mint <token contract>: <amount> -> <receiver>` fills only the receiver's tank, and `burn <token contract>: <amount> <holder>` drains only the holder's tank. For NFTs and ERC-1155, write the token ID after `#` and the count before it (`move art: #1 alice -> bob`, `move items: 2 #1 alice -> bob`); without a count it is one. Write balances with an ID the same way, as in `hold alice: #1 ART`.",
  ],
};
