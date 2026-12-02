# interactive-stage

| 条件 | 確かめ方 | 出元 |
|---|---|---|
| 舞台の行 (`choose`の`as`と`not`と`start`、属性の無い`press`と`keep`、`group`の中の`box`の`over`と`for`と`rows`、`name`、`row`、`note`、`answer`、`wait`、行の`[when: …]`) を書いた`try`の記法を`parseNotation`で原本のJSONに読み、`printNotation`で同じ記法に戻す | `pnpm exec vitest run packages/dragon/test/interactive-stage.test.ts`の検査`stage-notation-round-trip`が通る | #3593 |
| `[when: …]`が無い欄の名前か、`choose`に無い値を名指した時、`dragon check`がその行の番号を持つ誤りを1件出す | `pnpm exec vitest run packages/dragon/test/interactive-stage.test.ts`の検査`stage-when-unknown-pick-is-error`が通る | #3593 |
| 釦を押した時、選んだ値で成り立つ`[when: …]`の行と条件の無い行だけが段に入り、成り立たない行は段に入らない | `pnpm exec vitest run packages/dragon/test/interactive-stage.test.ts`の検査`stage-press-plays-only-matching-lines`が通る | #3593 |
| 段の中の`{欄}`は選んだ値の見せる字に、`for`を持つ箱の名札の所の`{欄}`はその値を`for`に持つ箱に、`{ほか}`は選ばれなかった値に読み替わる | `pnpm exec vitest run packages/dragon/test/interactive-stage.test.ts`の検査`stage-placeholders-resolve`が通る | #3593 |
| `not: <欄>`を持つ選ぶ欄で、もう一方と同じ値を選んだ時、もう一方の値が別の値に替わる | `pnpm exec vitest run packages/dragon/test/interactive-stage.test.ts`の検査`stage-not-keeps-picks-apart`が通る | #3593 |
| 値を選び直した時、`keep`の無い釦の図は台帳の行と箱の色と答えが押す前の形に戻る | `pnpm exec vitest run packages/dragon/test/interactive-stage.test.ts`の検査`stage-repick-resets`が通る | #3593 |
| `keep`を持つ釦を2回押した時、`row`の行が箱の台帳に2行積もり、「やり直す」を押すと押す前の形に戻る | `pnpm exec vitest run packages/dragon/test/interactive-stage.test.ts`の検査`stage-keep-accumulates-and-reset-clears`が通る | #3593 |
| `rows: 4`を持つ箱に5行目を足した時、新しい4行と「ほか1行」の行を出す | `pnpm exec vitest run packages/dragon/test/interactive-stage.test.ts`の検査`stage-rows-fold-older-lines`が通る | #3593 |
| 押した後の最後に、選んだ値で成り立つ`answer`の一文と理由が答えの欄に出て、`tone: warn`の答えは黄で出る | `pnpm exec vitest run packages/dragon/test/interactive-stage.test.ts`の検査`stage-answer-shows-matching-tone`が通る | #3593 |
| `canton-network`の見本を日本語で`packages/dragon/examples`に置き、`dragon check --layout`に掛けた時、誤りと字の重なりが0件になる | `pnpm exec vitest run packages/dragon/test/interactive-stage.test.ts`の検査`stage-canton-network-sample-clean`が通る | #3593 |
| `canton-network`の見本を書き出したHTMLを幅1440と幅390で開いた時、選ぶ欄3つと「送る」と「やり直す」の釦が枠の中に収まり、押すと答えの一文が出る | `pnpm exec vitest run packages/dragon/test/interactive-browser.test.ts`の検査`stage-export-plays-in-browser`が通る | #3593 |
| 常に、今ある試す図の見本`tx-block`は記法から読んだ原本が`tx-block.json`と一致する | `pnpm exec vitest run packages/dragon/test/interactive-diagram.test.ts`の検査`tx-block-example-matches-json`が通る | #3593 #3597 |
| `canton-network`の見本を英語でも`packages/dragon/examples`に置き、見本帳の試す図に2つの言葉の見本として並ぶ | `pnpm exec vitest run apps/playground-spa/src/lib/catalog-chunks.test.ts`の検査`catalog-notation-in-two-chunks`が通る | #3593 |
| 2つの言葉の記法の手引き (`quick-start`) の試す図の節が、舞台の行の書き方と見本を持つ | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`docs-describe-try-stage`が通る | #3593 |
| 検査の場面の行 (`inspect <箱>: <物> [from: <箱>, to: <箱>, key: <字>, ok: <字>, ng: <字>, look: <見た目>]`と、その下の`test <名前>: <説明> [fail: <欄> = <値>, why: <字>]`) を書いた`try`の記法を`parseNotation`で原本のJSONに読み、`printNotation`で同じ記法に戻す | `pnpm exec vitest run packages/dragon/test/interactive-inspect.test.ts`の検査`inspect-notation-round-trip`が通る | #3597 |
| `inspect`の箱か`from`か`to`が`box`の行に無い箱を名指した記法と、`look`が`circuit`と`paper`と`iso`のどれでもない記法を、`dragon check`がその行の番号を持つ誤りを1件出して拒む | `pnpm exec vitest run packages/dragon/test/interactive-inspect.test.ts`の検査`inspect-unknown-name-is-error`が通る | #3597 |
| 釦を押した時、全ての`test`が書いた順に走り、選んだ値で`fail`が成り立つ`test`だけが落ちた印になり、ほかは通った印になる | `pnpm exec vitest run packages/dragon/test/interactive-inspect.test.ts`の検査`inspect-press-fails-matching-test`が通る | #3597 |
| 落ちた`test`が1つでも在る時は`ng`の字を、無い時は`ok`の字を応答として`to`の箱へ送り、`to`の箱の字がその応答を受けた形に変わる | `pnpm exec vitest run packages/dragon/test/interactive-inspect.test.ts`の検査`inspect-reply-reaches-target`が通る | #3597 |
| `look`を書かない検査の場面は回路と信号 (`circuit`) で描かれ、`look: paper`は書類と判で、`look: iso`は立体の検査場で描かれる | `pnpm exec vitest run packages/dragon/test/interactive-inspect.test.ts`の検査`inspect-look-default-and-named`が通る | #3597 |
| 図の上の見た目の切替で別の見た目を選んだ時、選んだ値を保ったまま押す前の形でその見た目に描き直る | `pnpm exec vitest run packages/dragon/test/interactive-inspect.test.ts`の検査`inspect-look-switch-redraws`が通る | #3597 |
| Cantonの「取引のメッセージと検査」の検査の場面を日本語で`packages/dragon/examples/canton-checks.dragon`に置き、3つの見た目それぞれで`dragon check --layout`に掛けた時、誤りと字の重なりが0件になる | `pnpm exec vitest run packages/dragon/test/interactive-inspect.test.ts`の検査`inspect-canton-sample-clean`が通る | #3597 |
| `canton-checks`の見本を書き出したHTMLを幅1440と幅390で開いた時、選ぶ欄と「検査する」の釦と見た目の切替が枠の中に収まり、3つの見た目のどれでも押すと答えの一文が出る | `pnpm exec vitest run packages/dragon/test/interactive-browser.test.ts`の検査`inspect-export-plays-in-browser`が通る | #3597 |
| `canton-checks`の見本を英語でも`packages/dragon/examples`に置き、見本帳の試す図に2つの言葉の見本として並ぶ | `pnpm exec vitest run apps/playground-spa/src/lib/catalog-chunks.test.ts`の検査`catalog-notation-in-two-chunks`が通る | #3597 |
| 2つの言葉の記法の手引き (`quick-start`) の試す図の節が、検査の場面の行の書き方と見た目の選び方と見本を持つ | `pnpm exec vitest run packages/dragon/test/notation.test.ts`の検査`docs-describe-try-inspect`が通る | #3597 |
| 常に、検査の場面を持たない舞台の見本`canton-network`は、`dragon check --layout`で誤りと字の重なりが0件のまま | `pnpm exec vitest run packages/dragon/test/interactive-stage.test.ts`の検査`stage-canton-network-sample-clean`が通る | #3597 |
