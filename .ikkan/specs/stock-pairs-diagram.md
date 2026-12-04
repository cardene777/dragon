# stock-pairs-diagram

| Criterion | How to check | Origin |
|---|---|---|
| 原本のJSONの形の検査が、`stock`と`pairs`の図を受け付ける | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`schema-accepts-stock-and-pairs`が通る | #4178 |
| `stock`の記法(入れ物、物、出来事、入力、規則、順番の帯、表、`input`、`point`、`unlock`、`use`、`make`、`check`、`fail`、`refuse`、`line`、`pick`、`diff`、`set`、`note`)を読んで書き戻すと、同じ記法とJSONに戻る | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`stock-roundtrip-keeps-notation-and-json`が通る | #4178 |
| `stock`で使った物をもう一度`use`する記法と、宣言していない物を指す記法は、読む時に行と列と理由を名指す日本語と英語の誤りの文を返し、図を作るのを拒む | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`stock-refuses-second-use-and-unknown-item`が通る | #4178 |
| 既定の見え方では、物の集まりを左の縁に口のある入れ物で描き、出来事を口に立つ門で描き、`use`した物を入れ物の外の受け皿へ取り消し線付きの薄い姿で移し、`make`した物を門から入れ物へ入れる | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`stock-default-draws-container-gate-and-tray`が通る | #4178 |
| 頭の行に`[look: zones]`を書いた時は、未使用の区画と使用済みの区画を上下に描き、出来事を境に架かる橋で描く | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`stock-zones-look-draws-two-areas`が通る | #4178 |
| `use`と`make`の段で、使われない物は位置を変えず、新しい物は空いた所に入る | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`stock-keeps-unchanged-items-in-place`が通る | #4178 |
| `check`と`fail [stop]`の段で、門の横の規則に上から✓と✕と「—」を付け、`refuse`の段で入れ物を変えずに出来事に断りの札を付ける | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`stock-checks-rules-and-refuses`が通る | #4178 |
| `pick ... [sum]`の段で物に印を付けて合計の札を出し、`diff`の段で入力が指す物の金額の合計から作った物の金額の合計を引いた式の札を出す | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`stock-sums-and-diffs-amounts`が通る | #4178 |
| `set ... [by]`の段で表の行の値をその場で書き換え、前の値を取り消し線で並べる | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`stock-table-rewrites-in-place`が通る | #4178 |
| `[shape: chain]`では、出来事を左から右へ並ぶ点で描き、物を作った出来事から使った出来事へ入る線で描き、使われていない物の線の端を開けたまま残し、`pick unused`で開いた端の線と入れ物の中の同じ物を一緒に光らせる | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`stock-chain-shape-leaves-open-ends`が通る | #4178 |
| 枠の幅に390を渡して描いた時、`stock`の図は入れ物を下に置いて横にはみ出さず、`[shape: chain]`は出来事を上から下へ並べる | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`stock-fits-phone-width`が通る | #4178 |
| `pairs`の記法(列、部品、対、例、違う所)を読んで書き戻すと、同じ記法とJSONに戻り、列がちょうど2つでない記法と、宣言していない部品を結ぶ記法は日本語と英語の誤りの文を返して図を作るのを拒む | `pnpm exec vitest run packages/dragon/test/pairs-diagram.test.ts`の検査`pairs-roundtrip-and-refusals`が通る | #4178 |
| 既定の見え方では、2つの列を両端に丸の印の付いた矢印の無い線で結び、線の中ほどに対の中身を出し、対の2つの部品を同じ高さに揃える | `pnpm exec vitest run packages/dragon/test/pairs-diagram.test.ts`の検査`pairs-default-draws-joined-columns`が通る | #4178 |
| 頭の行に`[look: middle]`を書いた時は、対の中身を真ん中の列の札に置く | `pnpm exec vitest run packages/dragon/test/pairs-diagram.test.ts`の検査`pairs-middle-look-draws-center-column`が通る | #4178 |
| 段を送ると対を1組ずつ結び、例の段で前の札に取り消し線を引いて後の札を出し、違う所の段で左右に跨る帯を関わる対へ線で結ぶ | `pnpm exec vitest run packages/dragon/test/pairs-diagram.test.ts`の検査`pairs-steps-join-examples-and-differences`が通る | #4178 |
| 枠の幅に390を渡して描いた時、`pairs`の図は左右の列を上下に重ねて横にはみ出さない | `pnpm exec vitest run packages/dragon/test/pairs-diagram.test.ts`の検査`pairs-fits-phone-width`が通る | #4178 |
| `stock`と`pairs`の見本がそれぞれ4枚以上、日本語と英語の記法で在り、`dragon check --layout`に枠の幅を渡さない時と390を渡した時の両方で知らせが無い | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`stock-and-pairs-examples-pass-layout`が通る | #4178 |
| AIのskillの種類ごとの手引き(`plugins/dragon/skills/dragon/references/kinds/stock.md`と`pairs.md`)と早見表に2つの種類の書き方が在り、`musubi.json`の中身の名前に2つの種類が在る | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`stock-and-pairs-documented-for-skill`が通る | #4178 |
| HTMLに書き出す頁へ埋める1fileの再生のscript(`player.global.js`)が、2つの種類の図を描ける | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`player-global-draws-stock-and-pairs`が通る | #4178 |
| 軽い入口(`@cardenelabs/dragon/light`)で`loadFor`を待った後、2つの種類の図を読んで描ける | `pnpm exec vitest run packages/dragon/test/stock-diagram.test.ts`の検査`light-entry-draws-stock-and-pairs`が通る | #4178 |
| 今ある見本の描いた結果の指紋は変わらず、足した見本の行だけが増える | `pnpm exec vitest run packages/dragon/test/examples-svg.test.ts`の検査`examples-svg-unchanged`が通る | #4178 |
| カタログのどの種類も見本を4枚以上載せる | `pnpm exec vitest run apps/playground-spa/src/lib/kind-examples.test.ts`の検査`every-kind-has-four-examples`が通る | #4178 |
| 見本帳が最初に読むscriptとCSSはgzipで184KB以下のまま | `pnpm exec vitest run apps/playground-spa/src/lib/playground.test.ts`の検査`page-bundle-within-budget`が通る | #4178 |
